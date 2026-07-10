"""SilentEye Video Analytics Router."""
import os
import tempfile
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from supabase import Client

from app.core.supabase_client import get_supabase
from app.core.auth import get_current_user, verify_case_path
from app.services.video.video_service import VideoProcessor

router = APIRouter()


class VideoProcessRequest(BaseModel):
    evidence_id: str
    sample_interval: Optional[float] = 1.0
    threshold: Optional[float] = 0.3


@router.post("/process-video", summary="Run frame decoding and scene detection")
async def process_video(
    body: VideoProcessRequest,
    user: dict = Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """
    Download a video file from Supabase storage, decode frames, and run scene change detection.
    """
    # 1. Fetch evidence details from database
    resp = db.table("evidence").select("name, storage_path, case_id").eq("id", body.evidence_id).single().execute()
    if not resp.data:
        raise HTTPException(status_code=404, detail="Evidence item not found")

    row = resp.data
    storage_path = row.get("storage_path")
    case_id = row.get("case_id")

    if not storage_path:
        raise HTTPException(
            status_code=400,
            detail="Evidence item has no storage path — file was not uploaded to bucket.",
        )

    # 2. Authorize user case access
    await verify_case_path(case_id=case_id, user=user, db=db)

    tmp_path = None
    try:
        # 3. Download video file bytes from Supabase storage
        file_bytes = db.storage.from_("evidence").download(storage_path)

        # 4. Save to temporary file
        with tempfile.NamedTemporaryFile(delete=False, suffix=".mp4") as tmp:
            tmp.write(file_bytes)
            tmp_path = tmp.name

        # 5. Process video file
        result = VideoProcessor.process_video_file(
            tmp_path,
            sample_interval=body.sample_interval or 1.0,
            threshold=body.threshold or 0.3,
        )

        # 6. Save some of the video metadata back to the evidence record
        meta = result.get("metadata", {})
        db.table("evidence").update({
            "processing": "completed",
            "metadata": {
                "width": meta.get("width"),
                "height": meta.get("height"),
                "fps": meta.get("fps"),
                "duration": meta.get("duration_seconds"),
                "scene_changes": result.get("scene_change_count", 0),
            }
        }).eq("id", body.evidence_id).execute()

        return result

    except Exception as e:
        # Mark evidence as failed
        db.table("evidence").update({
            "processing": "failed",
            "ai_summary": f"Video analysis failed: {str(e)}"
        }).eq("id", body.evidence_id).execute()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Video pipeline failure: {str(e)}",
        )
    finally:
        # Clean temporary file
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.unlink(tmp_path)
            except Exception:
                pass
