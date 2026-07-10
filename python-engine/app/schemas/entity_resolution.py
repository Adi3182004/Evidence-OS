"""Pydantic schemas for Entity Resolution."""
from __future__ import annotations
from typing import List
from pydantic import BaseModel, Field


class MatchSignal(BaseModel):
    name: str
    value: float
    weight: float


class EntityCandidate(BaseModel):
    entity_a_id: str
    entity_a_kind: str
    entity_a_label: str
    entity_b_id: str
    entity_b_kind: str
    entity_b_label: str
    match_score: float = Field(ge=0.0, le=1.0)
    signals: List[MatchSignal] = []
    conflicts: List[MatchSignal] = []
    recommendation: str  # "merge" | "review" | "reject"


class EntityResolutionRequest(BaseModel):
    case_id: str
    threshold: float = Field(default=0.60, ge=0.1, le=1.0)
    entity_kinds: List[str] = ["person"]


class EntityResolutionResponse(BaseModel):
    case_id: str
    candidate_count: int
    candidates: List[EntityCandidate]
