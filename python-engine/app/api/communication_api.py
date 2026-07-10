"""Communication Intelligence API — NetworkX-based analysis."""
from __future__ import annotations

import statistics
from collections import Counter, defaultdict
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from supabase import Client

try:
    import networkx as nx
    _NX_AVAILABLE = True
except ImportError:
    _NX_AVAILABLE = False

from app.core.supabase_client import get_supabase
from app.core.auth import get_current_user, verify_case_path

router = APIRouter()


class CommAnalysisResponse(BaseModel):
    case_id: str
    message_count: int
    unique_senders: int
    channels: dict
    top_communicators: list
    spikes: list
    silence_periods: list
    key_relationships: list
    community_count: int
    communities: list


@router.get("/analyze/{case_id}", response_model=CommAnalysisResponse)
async def analyze_communication(
    case_id: str,
    user: dict = Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """
    Run communication intelligence analysis for a case.
    Uses NetworkX for community detection and centrality if available.
    """
    await verify_case_path(case_id=case_id, user=user, db=db)
    resp = db.table("communication_events").select("*").eq("case_id", case_id).order("ts").execute()
    events = resp.data or []

    if not events:
        return CommAnalysisResponse(
            case_id=case_id, message_count=0, unique_senders=0,
            channels={}, top_communicators=[], spikes=[], silence_periods=[],
            key_relationships=[], community_count=0, communities=[],
        )

    # Basic stats
    senders = Counter(e["sender"] for e in events)
    channels = Counter(e["channel"] for e in events)

    # Top communicators (sent + received)
    received: Counter = Counter()
    for e in events:
        for r in (e.get("recipients") or []):
            received[r] += 1

    all_actors = set(senders.keys()) | set(received.keys())
    top = sorted(
        [{"name": a, "sent": senders.get(a, 0), "received": received.get(a, 0),
          "total": senders.get(a, 0) + received.get(a, 0)} for a in all_actors],
        key=lambda x: x["total"], reverse=True
    )[:10]

    # Daily activity for spike detection
    daily: dict[str, int] = defaultdict(int)
    for e in events:
        day = e["ts"][:10]
        daily[day] += 1

    daily_values = list(daily.values())
    spikes = []
    if len(daily_values) >= 3:
        avg = statistics.mean(daily_values)
        std = statistics.stdev(daily_values) if len(daily_values) > 1 else 0
        threshold = avg + 2 * std
        spikes = [
            {"date": d, "count": c, "z_score": round((c - avg) / std, 2) if std else 0}
            for d, c in sorted(daily.items())
            if c > threshold
        ]

    # Key sender→recipient relationships
    pairs: Counter = Counter()
    for e in events:
        for r in (e.get("recipients") or []):
            if r != e["sender"]:
                pairs[tuple(sorted([e["sender"], r]))] += 1
    key_rels = [
        {"entities": list(pair), "message_count": cnt}
        for pair, cnt in pairs.most_common(10)
    ]

    # NetworkX community detection
    community_count = 0
    communities = []
    if _NX_AVAILABLE and events:
        G = nx.DiGraph()
        for e in events:
            for r in (e.get("recipients") or []):
                if G.has_edge(e["sender"], r):
                    G[e["sender"]][r]["weight"] = G[e["sender"]][r].get("weight", 0) + 1
                else:
                    G.add_edge(e["sender"], r, weight=1)
        # Convert to undirected for community detection
        U = G.to_undirected()
        try:
            comms = list(nx.community.greedy_modularity_communities(U))
            community_count = len(comms)
            communities = [sorted(list(c))[:8] for c in comms[:5]]  # top 5 communities, max 8 members shown
        except Exception:
            pass

    return CommAnalysisResponse(
        case_id=case_id,
        message_count=len(events),
        unique_senders=len(senders),
        channels=dict(channels),
        top_communicators=top,
        spikes=spikes,
        silence_periods=[],  # TODO: silence detection
        key_relationships=key_rels,
        community_count=community_count,
        communities=communities,
    )


@router.post("/import/{case_id}", summary="Import communication events from parsed data")
async def import_comm_events(
    case_id: str,
    events: list[dict],
    db: Client = Depends(get_supabase),
):
    """
    Bulk import normalised communication events for a case.
    Each event: {sender, recipients:[], channel, ts (ISO), message_text?, evidence_id?}
    """
    if not events:
        raise HTTPException(status_code=400, detail="No events provided")
    rows = []
    for e in events:
        rows.append({
            "case_id": case_id,
            "sender": e.get("sender", "unknown"),
            "recipients": e.get("recipients", []),
            "channel": e.get("channel", "unknown"),
            "ts": e.get("ts"),
            "message_text": e.get("message_text"),
            "subject": e.get("subject"),
            "evidence_id": e.get("evidence_id"),
        })
    resp = db.table("communication_events").insert(rows).execute()
    return {"case_id": case_id, "imported": len(rows)}
