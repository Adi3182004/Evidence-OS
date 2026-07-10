"""Pydantic schemas for Timeline Intelligence API."""
from __future__ import annotations

from datetime import datetime
from typing import Any, List, Optional

from pydantic import BaseModel, Field


class ExtractedTimestamp(BaseModel):
    source_id: str
    timestamp: datetime
    method: str
    confidence: float = Field(ge=0.0, le=1.0)
    context: Optional[str] = None


class TimelineGap(BaseModel):
    gap_start: datetime
    gap_end: datetime
    duration_seconds: int
    duration_human: str
    severity: str  # medium | high | critical
    confidence: float = Field(ge=0.0, le=1.0)
    before_event_id: Optional[str] = None
    after_event_id: Optional[str] = None
    explanation: str


class Contradiction(BaseModel):
    claim_a: str
    claim_b: str
    source_a_id: str
    source_b_id: str
    contradiction_type: str
    confidence: float = Field(ge=0.0, le=1.0)
    explanation: str


class SuspiciousSequence(BaseModel):
    pattern_name: str
    event_ids: List[str]
    confidence: float = Field(ge=0.0, le=1.0)
    explanation: str


class FusedEvent(BaseModel):
    id: str
    title: str
    ts: datetime
    event_type: str
    contributing_sources: List[str]
    time_spread_seconds: int
    confidence: float = Field(ge=0.0, le=1.0)
    explanation: str


class TimelineAnalysisResult(BaseModel):
    event_count: int
    extracted_timestamps: List[ExtractedTimestamp] = []
    gaps: List[TimelineGap] = []
    contradictions: List[Contradiction] = []
    suspicious_sequences: List[SuspiciousSequence] = []
    fused_events: List[FusedEvent] = []


# Request schemas
class TimelineAnalysisRequest(BaseModel):
    case_id: str
    min_gap_hours: float = Field(default=12.0, ge=1.0, le=720.0)

class ExtractTimestampsRequest(BaseModel):
    text: str
    source_id: str = "manual"
