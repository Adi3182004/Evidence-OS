"""
EVIDENCE OS — Python Intelligence Engine
FastAPI application entry point.
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api import (
    health,
    timeline_api,
    entity_resolution_api,
    communication_api,
    recommendations_api,
    evidence_api,
    graph_api,
    silenteye_api,
    investigation_api,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan — startup / shutdown."""
    print(f"[EVIDENCE OS] Intelligence engine starting on port {settings.PORT}")
    if settings.EVIDENCEOS_MODE == "local_demo":
        print(f"[EVIDENCE OS] >>> RUNNING IN LOCAL DEMO MODE (using SQLite: {settings.SQLITE_DB_PATH}) <<<")
    else:
        print(f"[EVIDENCE OS] >>> RUNNING IN STANDARD PRODUCTION SUPABASE MODE <<<")
    yield
    print("[EVIDENCE OS] Intelligence engine shutting down")


app = FastAPI(
    title="EVIDENCE OS — Python Intelligence Engine",
    description=(
        "Forensic intelligence service powering ChronoTwin timeline reconstruction, "
        "entity resolution, communication analysis, AI recommendations, and more."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS — allow the React frontend and Supabase edge functions
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080", "http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(health.router, tags=["Health"])
app.include_router(timeline_api.router, prefix="/api/v1/timeline", tags=["Timeline Intelligence"])
app.include_router(entity_resolution_api.router, prefix="/api/v1/entity-resolution", tags=["Entity Resolution"])
app.include_router(communication_api.router, prefix="/api/v1/communication", tags=["Communication Intelligence"])
app.include_router(recommendations_api.router, prefix="/api/v1/recommendations", tags=["AI Recommendations"])
app.include_router(evidence_api.router, prefix="/api/v1/evidence", tags=["Evidence Intelligence"])
app.include_router(graph_api.router, prefix="/api/v1/graph", tags=["Graph Intelligence"])
app.include_router(silenteye_api.router, prefix="/api/v1/silenteye", tags=["SilentEye Intelligence"])
app.include_router(investigation_api.router, tags=["Investigation Intelligence"])
app.include_router(investigation_api.auth_router, tags=["Authentication"])
