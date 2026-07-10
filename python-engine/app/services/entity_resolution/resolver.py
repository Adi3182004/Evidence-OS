"""
Entity Resolution Service — multi-signal fuzzy matching.

Uses RapidFuzz for string similarity, plus:
  - Normalized exact match
  - Email equality
  - Phone normalization
  - Alias/abbreviation overlap (A. Sharma ↔ Aditya Sharma)
  - Organization context
  - Shared evidence

Does NOT silently merge — returns candidate pairs for analyst review.
"""
from __future__ import annotations

import re
from typing import Any

from rapidfuzz import fuzz, process
from rapidfuzz.distance import Levenshtein

from app.schemas.entity_resolution import EntityCandidate, MatchSignal


# ─────────────────────────────────────────────
# NORMALISATION HELPERS
# ─────────────────────────────────────────────

def _normalise_name(name: str) -> str:
    """Lowercase, strip punctuation, collapse whitespace."""
    name = name.lower().strip()
    name = re.sub(r"[.\-',]", " ", name)
    name = re.sub(r"\s+", " ", name).strip()
    return name


def _normalise_phone(phone: str) -> str:
    """Strip all non-digit characters."""
    return re.sub(r"\D", "", phone)


def _abbreviation_match(a: str, b: str) -> float:
    """
    Check if one name is an abbreviation of the other.
    E.g. 'A. Sharma' ↔ 'Aditya Sharma' → True
    Returns confidence [0..1].
    """
    a_parts = a.split()
    b_parts = b.split()
    if len(a_parts) != len(b_parts):
        return 0.0

    scores = []
    for pa, pb in zip(a_parts, b_parts):
        # Initial abbreviation
        if len(pa) == 1 and pb.startswith(pa):
            scores.append(0.8)
        elif len(pb) == 1 and pa.startswith(pb):
            scores.append(0.8)
        else:
            scores.append(1.0 if pa == pb else 0.0)

    if any(s == 0.0 for s in scores):
        return 0.0
    return min(scores)


# ─────────────────────────────────────────────
# CORE MATCH FUNCTION
# ─────────────────────────────────────────────

def compare_entities(
    entity_a: dict[str, Any],
    entity_b: dict[str, Any],
    threshold: float = 0.60,
) -> EntityCandidate | None:
    """
    Compare two entity dicts and return a candidate if match_score >= threshold.
    Each entity dict should have: id, kind, label, email?, phone?, organization?, case_id?
    """
    a_label = entity_a.get("name") or entity_a.get("label") or ""
    b_label = entity_b.get("name") or entity_b.get("label") or ""

    if not a_label or not b_label:
        return None

    a_norm = _normalise_name(a_label)
    b_norm = _normalise_name(b_label)

    signals: list[MatchSignal] = []
    conflicts: list[MatchSignal] = []

    # Signal 1: Fuzzy name similarity
    ratio = fuzz.token_sort_ratio(a_norm, b_norm) / 100.0
    if ratio > 0.5:
        signals.append(MatchSignal(name="fuzzy_name", value=round(ratio, 3), weight=0.40))

    # Signal 2: Abbreviation match
    abbr = _abbreviation_match(a_norm, b_norm)
    if abbr > 0:
        signals.append(MatchSignal(name="abbreviation_match", value=abbr, weight=0.35))

    # Signal 3: Exact normalised match
    if a_norm == b_norm:
        signals.append(MatchSignal(name="exact_normalised", value=1.0, weight=0.50))

    # Signal 4: Email equality
    a_email = (entity_a.get("email") or "").lower().strip()
    b_email = (entity_b.get("email") or "").lower().strip()
    if a_email and b_email:
        if a_email == b_email:
            signals.append(MatchSignal(name="email_match", value=1.0, weight=0.60))
        else:
            conflicts.append(MatchSignal(name="email_mismatch", value=0.0, weight=0.20))

    # Signal 5: Phone equality
    a_phone = _normalise_phone(entity_a.get("phone") or "")
    b_phone = _normalise_phone(entity_b.get("phone") or "")
    if a_phone and b_phone and len(a_phone) >= 7:
        if a_phone == b_phone:
            signals.append(MatchSignal(name="phone_match", value=1.0, weight=0.55))
        else:
            conflicts.append(MatchSignal(name="phone_mismatch", value=0.0, weight=0.15))

    # Signal 6: Organization context
    a_org = _normalise_name(entity_a.get("organization") or "")
    b_org = _normalise_name(entity_b.get("organization") or "")
    if a_org and b_org:
        org_sim = fuzz.token_sort_ratio(a_org, b_org) / 100.0
        if org_sim > 0.8:
            signals.append(MatchSignal(name="org_match", value=org_sim, weight=0.25))
        elif org_sim < 0.3:
            conflicts.append(MatchSignal(name="org_mismatch", value=org_sim, weight=0.10))

    if not signals:
        return None

    # Weighted score
    total_weight = sum(s.weight for s in signals)
    conflict_penalty = sum(c.weight for c in conflicts)
    score = sum(s.value * s.weight for s in signals) / total_weight if total_weight else 0.0
    score = max(0.0, score - conflict_penalty * 0.5)

    if score < threshold:
        return None

    return EntityCandidate(
        entity_a_id=entity_a.get("id", ""),
        entity_a_kind=entity_a.get("kind", "person"),
        entity_a_label=a_label,
        entity_b_id=entity_b.get("id", ""),
        entity_b_kind=entity_b.get("kind", "person"),
        entity_b_label=b_label,
        match_score=round(score, 3),
        signals=signals,
        conflicts=conflicts,
        recommendation="review" if score < 0.85 else "merge",
    )


def resolve_entities(
    entities: list[dict[str, Any]],
    threshold: float = 0.60,
) -> list[EntityCandidate]:
    """
    Run pairwise entity resolution across a list of entity dicts.
    Returns candidate match pairs above threshold.
    O(n²) — suitable for case-scoped entity sets (<500 entities).
    """
    candidates: list[EntityCandidate] = []
    seen: set[tuple[str, str]] = set()

    for i in range(len(entities)):
        for j in range(i + 1, len(entities)):
            a, b = entities[i], entities[j]
            # Don't compare entities of completely different kinds
            if a.get("kind") and b.get("kind") and a["kind"] != b["kind"]:
                continue

            pair_key = tuple(sorted([a.get("id", ""), b.get("id", "")]))
            if pair_key in seen:
                continue
            seen.add(pair_key)

            candidate = compare_entities(a, b, threshold=threshold)
            if candidate:
                candidates.append(candidate)

    # Sort by match_score descending
    candidates.sort(key=lambda c: c.match_score, reverse=True)
    return candidates
