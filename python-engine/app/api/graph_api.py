"""Graph Intelligence API — NetworkX-based analysis and path finding."""
from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException
from supabase import Client

from app.core.supabase_client import get_supabase

router = APIRouter()

try:
    import networkx as nx
    _NX = True
except ImportError:
    _NX = False


def _build_case_graph(db: Client, case_id: str):
    """Build a NetworkX graph from case entities and relationships."""
    if not _NX:
        return None, []

    G = nx.Graph()

    people = db.table("people").select("id,name,risk").eq("case_id", case_id).execute().data or []
    orgs = db.table("organizations").select("id,name,risk").eq("case_id", case_id).execute().data or []
    vehicles = db.table("vehicles").select("id,plate").eq("case_id", case_id).execute().data or []
    rels = db.table("relationships").select("*").eq("case_id", case_id).execute().data or []

    for p in people:
        G.add_node(p["id"], label=p["name"], kind="person", risk=p.get("risk", 0))
    for o in orgs:
        G.add_node(o["id"], label=o["name"], kind="org", risk=o.get("risk", 0))
    for v in vehicles:
        G.add_node(v["id"], label=v.get("plate", ""), kind="vehicle")

    for r in rels:
        src = r.get("from_entity", "")
        tgt = r.get("to_entity", "")
        if src and tgt:
            G.add_edge(src, tgt, label=r.get("label", "related"))

    return G, rels


from app.core.auth import get_current_user, verify_case_path


@router.get("/centrality/{case_id}", summary="Compute node centrality scores")
async def get_centrality(
    case_id: str,
    user: dict = Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """
    Compute betweenness and degree centrality for all entities in a case.
    High-centrality nodes are likely key connectors in the investigation.
    """
    await verify_case_path(case_id=case_id, user=user, db=db)
    if not _NX:
        raise HTTPException(status_code=501, detail="NetworkX not available")

    G, _ = _build_case_graph(db, case_id)
    if not G or G.number_of_nodes() == 0:
        return {"case_id": case_id, "nodes": []}

    degree = dict(nx.degree_centrality(G))
    betweenness = dict(nx.betweenness_centrality(G))

    results = []
    for node_id, data in G.nodes(data=True):
        results.append({
            "id": node_id,
            "label": data.get("label", node_id),
            "kind": data.get("kind", "unknown"),
            "risk": data.get("risk", 0),
            "degree_centrality": round(degree.get(node_id, 0), 4),
            "betweenness_centrality": round(betweenness.get(node_id, 0), 4),
        })

    results.sort(key=lambda x: x["betweenness_centrality"], reverse=True)
    return {"case_id": case_id, "node_count": len(results), "nodes": results}


@router.get("/path/{case_id}", summary="Find shortest path between two entities")
async def find_path(
    case_id: str,
    from_id: str,
    to_id: str,
    user: dict = Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """Find and explain the shortest relationship path between two entities."""
    await verify_case_path(case_id=case_id, user=user, db=db)
    if not _NX:
        raise HTTPException(status_code=501, detail="NetworkX not available")

    G, rels = _build_case_graph(db, case_id)
    if not G:
        raise HTTPException(status_code=404, detail="Could not build graph")

    if from_id not in G or to_id not in G:
        raise HTTPException(status_code=404, detail="One or both entity IDs not found in graph")

    try:
        path = nx.shortest_path(G, source=from_id, target=to_id)
    except nx.NetworkXNoPath:
        return {"case_id": case_id, "connected": False, "path": [], "explanation": "No path found between these entities."}

    # Build explanation
    rel_map = {(r.get("from_entity"), r.get("to_entity")): r.get("label", "related") for r in rels}
    steps = []
    for i in range(len(path) - 1):
        a, b = path[i], path[i + 1]
        label = rel_map.get((a, b)) or rel_map.get((b, a)) or "related to"
        a_data = G.nodes[a]
        b_data = G.nodes[b]
        steps.append({
            "from": {"id": a, "label": a_data.get("label", a), "kind": a_data.get("kind")},
            "to": {"id": b, "label": b_data.get("label", b), "kind": b_data.get("kind")},
            "relationship": label,
        })

    return {
        "case_id": case_id,
        "connected": True,
        "hop_count": len(path) - 1,
        "path": path,
        "steps": steps,
    }
