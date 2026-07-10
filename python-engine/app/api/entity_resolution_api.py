"""Entity Resolution API endpoints."""
from fastapi import APIRouter, HTTPException, Depends
from supabase import Client

from app.core.supabase_client import get_supabase
from app.core.auth import get_current_user, verify_case_path
from app.schemas.entity_resolution import EntityResolutionRequest, EntityResolutionResponse
from app.services.entity_resolution.resolver import resolve_entities

router = APIRouter()


@router.post("/resolve", response_model=EntityResolutionResponse)
async def resolve_case_entities(
    body: EntityResolutionRequest,
    user: dict = Depends(get_current_user),
    db: Client = Depends(get_supabase),
) -> EntityResolutionResponse:
    """
    Run entity resolution across people (and optionally orgs/vehicles) in a case.
    Returns candidate duplicate pairs ranked by match score.
    """
    await verify_case_path(case_id=body.case_id, user=user, db=db)
    entities: list[dict] = []

    for kind in body.entity_kinds:
        table = {
            "person": "people",
            "org": "organizations",
            "vehicle": "vehicles",
        }.get(kind)
        if not table:
            continue

        resp = db.table(table).select("*").eq("case_id", body.case_id).execute()
        for row in resp.data or []:
            row["kind"] = kind
            # Normalise label field
            if "name" not in row and "plate" in row:
                row["name"] = f"{row.get('make', '')} {row.get('model', '')} {row.get('plate', '')}".strip()
            entities.append(row)

    candidates = resolve_entities(entities, threshold=body.threshold)

    # Persist candidates to DB
    if candidates:
        rows = []
        for c in candidates:
            rows.append({
                "case_id": body.case_id,
                "entity_a_id": c.entity_a_id,
                "entity_a_kind": c.entity_a_kind,
                "entity_a_label": c.entity_a_label,
                "entity_b_id": c.entity_b_id,
                "entity_b_kind": c.entity_b_kind,
                "entity_b_label": c.entity_b_label,
                "match_score": float(c.match_score),
                "signals": [s.model_dump() for s in c.signals],
                "conflicts": [s.model_dump() for s in c.conflicts],
            })
        # Clear old pending candidates, re-insert
        db.table("entity_resolution_candidates").delete().eq("case_id", body.case_id).eq("decision", "pending").execute()
        db.table("entity_resolution_candidates").insert(rows).execute()

    return EntityResolutionResponse(
        case_id=body.case_id,
        candidate_count=len(candidates),
        candidates=candidates,
    )


@router.get("/candidates/{case_id}", summary="Get saved resolution candidates")
async def get_candidates(
    case_id: str,
    user: dict = Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """Return persisted entity resolution candidates for a case."""
    await verify_case_path(case_id=case_id, user=user, db=db)
    resp = db.table("entity_resolution_candidates").select("*").eq("case_id", case_id).eq("decision", "pending").execute()
    return {"case_id": case_id, "candidates": resp.data or []}


@router.post("/decide/{candidate_id}", summary="Accept or reject a candidate pair")
async def decide_candidate(
    candidate_id: str,
    decision: str,  # "merged" | "rejected"
    user: dict = Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """Record analyst decision on an entity resolution candidate."""
    if decision not in ("merged", "rejected"):
        raise HTTPException(status_code=400, detail="decision must be 'merged' or 'rejected'")

    # Authorize decision by verifying user has access to this case
    resp = db.table("entity_resolution_candidates").select("case_id").eq("id", candidate_id).execute()
    if not resp.data:
        raise HTTPException(status_code=404, detail="Candidate not found")
    case_id = resp.data[0]["case_id"]
    await verify_case_path(case_id=case_id, user=user, db=db)

    db.table("entity_resolution_candidates").update({"decision": decision}).eq("id", candidate_id).execute()
    return {"ok": True, "candidate_id": candidate_id, "decision": decision}

