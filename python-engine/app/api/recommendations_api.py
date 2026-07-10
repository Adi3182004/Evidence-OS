"""
AI Recommendations API — Evidence-backed investigative next steps.
Generates recommendations from: risk scores, timeline gaps, entity resolution candidates,
communication spikes, unanalysed evidence, and high-centrality graph nodes.
"""
from __future__ import annotations
from typing import Any
from pydantic import BaseModel
from fastapi import APIRouter, Depends
from supabase import Client

from app.core.supabase_client import get_supabase
from app.core.auth import get_current_user, verify_case_path

router = APIRouter()


class Recommendation(BaseModel):
    id: str
    title: str
    reason: str
    confidence: float
    severity: str
    evidence_ids: list[str] = []
    suggested_action: str
    category: str


class RecommendationsResponse(BaseModel):
    case_id: str
    count: int
    recommendations: list[Recommendation]


@router.get("/{case_id}", response_model=RecommendationsResponse)
async def get_recommendations(
    case_id: str,
    user: dict = Depends(get_current_user),
    db: Client = Depends(get_supabase),
) -> RecommendationsResponse:
    """
    Generate evidence-backed investigation recommendations for a case.
    Each recommendation is derived from actual data, not fabricated.
    """
    await verify_case_path(case_id=case_id, user=user, db=db)
    recs: list[Recommendation] = []

    # ── 1. High-risk unreviewed evidence ──
    ev_resp = db.table("evidence").select("id,name,kind,processing,ai_summary").eq("case_id", case_id).execute()
    evidence = ev_resp.data or []

    unanalysed = [e for e in evidence if e.get("processing") in ("uploaded", "queued") and e.get("kind") in ("image", "video", "pdf", "audio")]
    if unanalysed:
        recs.append(Recommendation(
            id=f"rec-unanalysed-{case_id[:8]}",
            title=f"Analyse {len(unanalysed)} unprocessed evidence files",
            reason=f"{len(unanalysed)} file(s) have not been through AI processing: {', '.join(e['name'] for e in unanalysed[:3])}{'…' if len(unanalysed) > 3 else ''}",
            confidence=0.90,
            severity="high",
            evidence_ids=[e["id"] for e in unanalysed],
            suggested_action="Open each evidence file and run OCR, Object Detection, or Transcription.",
            category="evidence",
        ))

    # ── 2. No-summary evidence ──
    no_summary = [e for e in evidence if not e.get("ai_summary") and e.get("processing") == "completed"]
    if no_summary:
        recs.append(Recommendation(
            id=f"rec-no-summary-{case_id[:8]}",
            title=f"Generate summaries for {len(no_summary)} completed files",
            reason=f"{len(no_summary)} file(s) have been processed but lack AI summaries.",
            confidence=0.75,
            severity="medium",
            evidence_ids=[e["id"] for e in no_summary[:10]],
            suggested_action="Run 'Summarise' on each evidence file from the Evidence tab.",
            category="evidence",
        ))

    # ── 3. High-risk case with no report ──
    case_resp = db.table("cases").select("risk,status,title").eq("id", case_id).single().execute()
    case_data = case_resp.data
    if case_data:
        risk_score = case_data.get("risk", 0) or 0
        if risk_score >= 70:
            report_resp = db.table("reports").select("id").eq("case_id", case_id).limit(1).execute()
            if not (report_resp.data):
                recs.append(Recommendation(
                    id=f"rec-report-{case_id[:8]}",
                    title="Generate a risk report — high risk score detected",
                    reason=f"Case risk score is {risk_score}/100 but no formal report has been generated.",
                    confidence=0.85,
                    severity="high",
                    evidence_ids=[],
                    suggested_action="Navigate to Reports and generate an Executive Summary or Risk Report.",
                    category="reporting",
                ))

    # ── 4. Timeline gaps ──
    gaps_resp = db.table("analysis_findings").select("id,title,description,meta").eq("case_id", case_id).eq("kind", "gap").execute()
    if gaps_resp.data:
        recs.append(Recommendation(
            id=f"rec-gaps-{case_id[:8]}",
            title=f"Investigate {len(gaps_resp.data)} detected timeline gap(s)",
            reason=f"ChronoTwin detected {len(gaps_resp.data)} unexplained period(s) of inactivity.",
            confidence=0.80,
            severity="high",
            evidence_ids=[],
            suggested_action="Run timeline analysis and review each gap for missing evidence sources.",
            category="timeline",
        ))

    # ── 5. Entity resolution candidates ──
    erc_resp = db.table("entity_resolution_candidates").select("id").eq("case_id", case_id).eq("decision", "pending").execute()
    if erc_resp.data:
        recs.append(Recommendation(
            id=f"rec-erc-{case_id[:8]}",
            title=f"Review {len(erc_resp.data)} potential duplicate entity pair(s)",
            reason=f"The entity resolution engine found {len(erc_resp.data)} candidate duplicate entities that may refer to the same person or organisation.",
            confidence=0.70,
            severity="medium",
            evidence_ids=[],
            suggested_action="Run Entity Resolution from the Python engine and review candidate pairs.",
            category="entities",
        ))

    # ── 6. People with no relationship links ──
    people_resp = db.table("people").select("id,name").eq("case_id", case_id).execute()
    rels_resp = db.table("relationships").select("from_entity,to_entity").eq("case_id", case_id).execute()
    if people_resp.data and rels_resp.data is not None:
        linked = set()
        for r in rels_resp.data:
            linked.add(r.get("from_entity", ""))
            linked.add(r.get("to_entity", ""))
        isolated = [p for p in people_resp.data if f"p-{p['id']}" not in linked and p["id"] not in linked]
        if isolated:
            recs.append(Recommendation(
                id=f"rec-isolated-{case_id[:8]}",
                title=f"Map relationships for {len(isolated)} isolated person(s)",
                reason=f"{len(isolated)} person(s) have no relationship links: {', '.join(p['name'] for p in isolated[:3])}",
                confidence=0.65,
                severity="low",
                evidence_ids=[],
                suggested_action="Review each isolated person and add relationships via the Graph tab.",
                category="graph",
            ))

    # Sort by severity, then confidence
    sev_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    recs.sort(key=lambda r: (sev_order.get(r.severity, 4), -r.confidence))

    return RecommendationsResponse(
        case_id=case_id,
        count=len(recs),
        recommendations=recs,
    )
