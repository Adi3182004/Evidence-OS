"""Timeline Intelligence API endpoints — ChronoTwin engine."""
from fastapi import APIRouter, HTTPException, Depends
from supabase import Client

from app.core.supabase_client import get_supabase
from app.core.auth import get_current_user, verify_case_path
from app.schemas.timeline import (
    TimelineAnalysisRequest,
    TimelineAnalysisResult,
    ExtractTimestampsRequest,
)
from app.services.timeline.chronotwin import analyze_timeline, extract_timestamps_from_text

router = APIRouter()


@router.post("/analyze/{case_id}", response_model=TimelineAnalysisResult)
async def analyze_case_timeline(
    case_id: str,
    body: TimelineAnalysisRequest | None = None,
    user: dict = Depends(get_current_user),
    db: Client = Depends(get_supabase),
) -> TimelineAnalysisResult:
    """
    Run full ChronoTwin analysis on all timeline events for a case.
    Returns gaps, contradictions, suspicious sequences, and extracted timestamps from evidence text.
    """
    await verify_case_path(case_id=case_id, user=user, db=db)
    min_gap_hours = body.min_gap_hours if body else 12.0

    # Fetch timeline events
    resp = db.table("timeline_events").select("*").eq("case_id", case_id).order("ts").execute()
    if resp.data is None:
        raise HTTPException(status_code=404, detail=f"Case {case_id} not found or has no events")

    events = resp.data or []

    # Fetch evidence text (OCR + transcripts) for timestamp extraction
    ev_resp = db.table("evidence").select("id,ocr_text,transcript,ai_summary").eq("case_id", case_id).execute()
    evidence_texts = []
    for ev in (ev_resp.data or []):
        combined = " ".join(filter(None, [ev.get("ocr_text"), ev.get("transcript"), ev.get("ai_summary")]))
        if combined.strip():
            evidence_texts.append({"id": ev["id"], "text": combined})

    result = analyze_timeline(events, evidence_texts=evidence_texts, min_gap_hours=min_gap_hours)

    # Persist gaps and contradictions as analysis_findings
    _persist_findings(db, case_id, result)

    return result


@router.post("/extract-timestamps", summary="Extract timestamps from freeform text")
async def extract_timestamps(body: ExtractTimestampsRequest, user: dict = Depends(get_current_user)):
    """Extract candidate timestamps from a block of text."""
    timestamps = extract_timestamps_from_text(body.text, source_id=body.source_id)
    return {"count": len(timestamps), "timestamps": [t.model_dump() for t in timestamps]}


@router.get("/gaps/{case_id}", summary="Get persisted timeline gaps")
async def get_timeline_gaps(
    case_id: str,
    user: dict = Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """Return persisted gap findings for a case."""
    await verify_case_path(case_id=case_id, user=user, db=db)
    resp = db.table("analysis_findings").select("*").eq("case_id", case_id).eq("kind", "gap").execute()
    return {"case_id": case_id, "gaps": resp.data or []}


@router.get("/contradictions/{case_id}", summary="Get persisted contradictions")
async def get_contradictions(
    case_id: str,
    user: dict = Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """Return persisted contradiction findings for a case."""
    await verify_case_path(case_id=case_id, user=user, db=db)
    resp = db.table("analysis_findings").select("*").eq("case_id", case_id).eq("kind", "contradiction").execute()
    return {"case_id": case_id, "contradictions": resp.data or []}



def _persist_findings(db: Client, case_id: str, result: TimelineAnalysisResult) -> None:
    """Save gaps and contradictions as analysis_findings rows."""
    rows = []
    for gap in result.gaps:
        rows.append({
            "case_id": case_id,
            "kind": "gap",
            "title": f"Timeline gap: {gap.duration_human}",
            "description": gap.explanation,
            "confidence": float(gap.confidence),
            "severity": gap.severity,
            "meta": {
                "gap_start": gap.gap_start.isoformat(),
                "gap_end": gap.gap_end.isoformat(),
                "duration_seconds": gap.duration_seconds,
                "before_event_id": gap.before_event_id,
                "after_event_id": gap.after_event_id,
            },
        })
    for c in result.contradictions:
        rows.append({
            "case_id": case_id,
            "kind": "contradiction",
            "title": f"Contradiction: {c.contradiction_type}",
            "description": c.explanation,
            "confidence": float(c.confidence),
            "severity": "high",
            "meta": {
                "claim_a": c.claim_a,
                "claim_b": c.claim_b,
                "source_a_id": c.source_a_id,
                "source_b_id": c.source_b_id,
            },
        })
    if rows:
        # Upsert (delete old findings of same kind/case, re-insert)
        db.table("analysis_findings").delete().eq("case_id", case_id).in_("kind", ["gap", "contradiction"]).execute()
        db.table("analysis_findings").insert(rows).execute()
