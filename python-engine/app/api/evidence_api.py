"""Evidence Intelligence API — hashing, integrity, custody, duplicate detection."""
from __future__ import annotations

import hashlib
import io
from typing import Optional

from fastapi import APIRouter, Depends, File, UploadFile, HTTPException
from pydantic import BaseModel
from supabase import Client

from app.core.supabase_client import get_supabase
from app.core.auth import get_current_user, verify_case_path

router = APIRouter()


class IntegrityResult(BaseModel):
    evidence_id: str
    stored_hash: Optional[str]
    computed_hash: Optional[str]
    match: Optional[bool]
    file_size: Optional[int]
    status: str
    message: str


class DuplicateCandidate(BaseModel):
    evidence_a_id: str
    evidence_b_id: str
    method: str
    similarity: float
    recommendation: str


@router.post("/hash", summary="Compute SHA-256 hash of uploaded file")
async def compute_hash(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    """Compute SHA-256 hash of a file without storing it."""
    sha256 = hashlib.sha256()
    content = await file.read()
    sha256.update(content)
    digest = sha256.hexdigest()
    return {
        "filename": file.filename,
        "size_bytes": len(content),
        "sha256": digest,
        "content_type": file.content_type,
    }


@router.get("/integrity/{evidence_id}", response_model=IntegrityResult)
async def check_integrity(
    evidence_id: str,
    user: dict = Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """
    Check evidence integrity — compare stored hash against re-downloaded file.
    Returns pass/fail and custody record.
    """
    resp = db.table("evidence").select("id,name,hash,size,storage_path,case_id").eq("id", evidence_id).single().execute()
    row = resp.data

    if not row:
        raise HTTPException(status_code=404, detail="Evidence not found")

    # Authorize checking if the user has access to this case
    case_id = row.get("case_id")
    await verify_case_path(case_id=case_id, user=user, db=db)


    stored_hash = row.get("hash")
    storage_path = row.get("storage_path")
    case_id = row.get("case_id")

    if not storage_path:
        return IntegrityResult(
            evidence_id=evidence_id,
            stored_hash=stored_hash,
            computed_hash=None,
            match=None,
            file_size=row.get("size"),
            status="no_file",
            message="No storage path — file was not persisted to storage.",
        )

    if not stored_hash:
        return IntegrityResult(
            evidence_id=evidence_id,
            stored_hash=None,
            computed_hash=None,
            match=None,
            file_size=row.get("size"),
            status="no_hash",
            message="No hash stored for this evidence. Run hashing at upload time.",
        )

    # Attempt to download and verify
    try:
        file_resp = db.storage.from_("evidence").download(storage_path)
        computed = hashlib.sha256(file_resp).hexdigest()
        match = stored_hash.lower() == computed.lower()

        # Record custody event
        db.table("custody_events").insert({
            "evidence_id": evidence_id,
            "case_id": case_id,
            "verb": "hash_verified",
            "hash_match": match,
            "note": f"Automated integrity check: {'PASS' if match else 'FAIL'}",
        }).execute()

        return IntegrityResult(
            evidence_id=evidence_id,
            stored_hash=stored_hash,
            computed_hash=computed,
            match=match,
            file_size=len(file_resp),
            status="verified",
            message=f"Integrity check {'PASSED' if match else 'FAILED — possible tampering or corruption'}.",
        )
    except Exception as e:
        return IntegrityResult(
            evidence_id=evidence_id,
            stored_hash=stored_hash,
            computed_hash=None,
            match=None,
            file_size=row.get("size"),
            status="error",
            message=f"Could not download file: {e}",
        )


@router.get("/duplicates/{case_id}", summary="Find exact duplicate evidence files")
async def find_duplicates(case_id: str, db: Client = Depends(get_supabase)):
    """
    Find exact duplicates by SHA-256 hash comparison within a case.
    Returns candidate pairs with method and similarity.
    """
    resp = db.table("evidence").select("id,name,hash,size,kind").eq("case_id", case_id).not_.is_("hash", "null").execute()
    files = resp.data or []

    candidates: list[DuplicateCandidate] = []
    hash_map: dict[str, list[dict]] = {}

    for f in files:
        h = (f.get("hash") or "").lower()
        if h:
            hash_map.setdefault(h, []).append(f)

    for h, group in hash_map.items():
        if len(group) < 2:
            continue
        for i in range(len(group)):
            for j in range(i + 1, len(group)):
                candidates.append(DuplicateCandidate(
                    evidence_a_id=group[i]["id"],
                    evidence_b_id=group[j]["id"],
                    method="sha256_exact",
                    similarity=1.0,
                    recommendation=f"'{group[i]['name']}' and '{group[j]['name']}' are identical files.",
                ))

    return {"case_id": case_id, "duplicate_count": len(candidates), "candidates": [c.model_dump() for c in candidates]}


@router.get("/custody/{evidence_id}", summary="Get chain-of-custody events for evidence")
async def get_custody(evidence_id: str, db: Client = Depends(get_supabase)):
    """Return the chain-of-custody record for a piece of evidence."""
    resp = db.table("custody_events").select("*").eq("evidence_id", evidence_id).order("created_at").execute()
    return {"evidence_id": evidence_id, "custody_events": resp.data or []}
