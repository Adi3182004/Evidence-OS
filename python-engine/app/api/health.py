"""Health check endpoint."""
import platform
import sys
from datetime import datetime, timezone

from fastapi import APIRouter
from pydantic import BaseModel

from app.core.config import settings

router = APIRouter()


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    environment: str
    timestamp: str
    python_version: str
    features: dict


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Return service health and feature availability."""
    return HealthResponse(
        status="ok",
        service="EVIDENCE OS — Python Intelligence Engine",
        version="1.0.0",
        environment=settings.ENV,
        timestamp=datetime.now(timezone.utc).isoformat(),
        python_version=f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}",
        features={
            "timeline_intelligence": True,
            "entity_resolution": True,
            "communication_analysis": True,
            "recommendations": True,
            "evidence_hashing": True,
            "graph_analysis": True,
            "spacy_nlp": settings.ENABLE_SPACY_NLP,
            "yolo_vision": settings.ENABLE_YOLO_VISION,
            "speaker_diarization": settings.ENABLE_PYANNOTE_DIARIZATION,
            "openai_available": bool(settings.OPENAI_API_KEY),
            "google_ai_available": bool(settings.GOOGLE_API_KEY),
            "supabase_connected": bool(settings.SUPABASE_URL),
        },
    )
