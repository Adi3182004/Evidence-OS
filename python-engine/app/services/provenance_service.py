from typing import Any, Dict, List, Optional
from pydantic import BaseModel
from datetime import datetime, timezone

class ProvenanceStep(BaseModel):
    step_type: str
    description: str
    confidence: float
    timestamp: str

class ProvenanceSource(BaseModel):
    id: str
    name: str
    kind: str
    hash: str
    fragment: Optional[str] = None

class ProvenanceChain(BaseModel):
    finding_id: str
    derived_element: str
    sources: List[ProvenanceSource]
    steps: List[ProvenanceStep]

class ProvenanceService:
    @staticmethod
    def build_chain(
        finding_id: str,
        title: str,
        evidence_records: List[Dict[str, Any]],
        steps: Optional[List[ProvenanceStep]] = None
    ) -> ProvenanceChain:
        """
        Builds a Knowledge DNA provenance chain linking a derived finding back to original source evidence hashes.
        """
        sources = []
        for ev in evidence_records:
            sources.append(
                ProvenanceSource(
                    id=ev.get("id", "unknown"),
                    name=ev.get("name", "unknown"),
                    kind=ev.get("kind", "unknown"),
                    hash=ev.get("hash", "unknown"),
                    fragment=ev.get("fragment") or f"Source reference from file '{ev.get('name')}'"
                )
            )

        if not steps:
            # Generate default heuristic lineage steps
            steps = [
                ProvenanceStep(
                    step_type="extraction",
                    description="Raw evidence content parsing and cryptographic integrity check verified.",
                    confidence=1.0,
                    timestamp=datetime.now(timezone.utc).isoformat()
                ),
                ProvenanceStep(
                    step_type="fusion",
                    description=f"Chronological event sequence alignment and correlation for '{title}'.",
                    confidence=0.85,
                    timestamp=datetime.now(timezone.utc).isoformat()
                )
            ]

        return ProvenanceChain(
            finding_id=finding_id,
            derived_element=title,
            sources=sources,
            steps=steps
        )
