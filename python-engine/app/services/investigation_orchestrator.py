import os
import json
from datetime import datetime, timezone
from typing import Dict, List, Any, Optional
from uuid import UUID

from app.core.supabase_client import get_supabase
from app.services.timeline.chronotwin import analyze_timeline
from app.services.confidence_service import ConfidenceEngine, ConfidenceReport
from app.services.provenance_service import ProvenanceService

class InvestigationOrchestrator:
    @staticmethod
    def run_investigation(case_id: str, db=None) -> Dict[str, Any]:
        """
        Orchestrates the complete Case Zero pipeline.
        Runs timeline reconstruction, gap detection, contradiction detection,
        communication anomalies, confidence scoring, and persists findings using repository pattern.
        """
        from app.core.config import settings
        if settings.EVIDENCEOS_MODE == "local_demo":
            from app.repositories.sqlite_investigation_repository import SQLiteInvestigationRepository
            db_path = getattr(db, "db_path", None)
            repo = SQLiteInvestigationRepository(db_path)
        else:
            from app.repositories.supabase_investigation_repository import SupabaseInvestigationRepository
            repo = SupabaseInvestigationRepository(db or get_supabase())

        print(f"Starting investigation orchestration for case {case_id} via {repo.__class__.__name__}...")

        # 1. Load evidence
        evidence_list = repo.load_evidence(case_id)
        evidence_map = {e["id"]: e for e in evidence_list}

        # 2. Load timeline events
        events = repo.load_timeline_events(case_id)

        # 3. Load communication events
        comm_events = repo.load_communication_events(case_id)

        # 4. Run ChronoTwin timeline analysis
        # Map DB model fields to timeline analysis inputs
        mapped_events = []
        for e in events:
            mapped_events.append({
                "id": e["id"],
                "ts": e["ts"],
                "title": e["title"],
                "actor": e.get("actor") or "",
                "location": e.get("location") or "",
                "description": e.get("description") or "",
                "kind": e.get("kind") or "note"
            })

        evidence_texts = []
        for ev in evidence_list:
            if ev.get("metadata") and isinstance(ev["metadata"], dict) and ev["metadata"].get("extracted_text"):
                evidence_texts.append({
                    "id": ev["id"],
                    "text": ev["metadata"]["extracted_text"]
                })
            elif ev.get("name") == "emails_export.json" or ev.get("name") == "chats_export.json":
                evidence_texts.append({
                    "id": ev["id"],
                    "text": f"Subject and communication export with timestamp clues."
                })

        # Run timeline engine
        analysis_result = analyze_timeline(mapped_events, evidence_texts=evidence_texts, min_gap_hours=1.0)

        # 5. Clean up old findings for this case run to ensure clean update
        repo.delete_analysis_findings(case_id)

        # 6. Generate and persist findings
        generated_findings = []
        
        # 6a. Process Contradictions
        for contra in analysis_result.contradictions:
            # Gather associated evidence IDs
            linked_ev_ids = []
            ev_1 = None
            ev_2 = None
            
            # Find evidence contributing to contradiction
            if "email" in contra.claim_a.lower() or "email" in contra.claim_b.lower():
                ev_1 = next((e for e in evidence_list if "email" in e["name"].lower()), None)
            if "badge" in contra.claim_a.lower() or "badge" in contra.claim_b.lower() or "access" in contra.claim_a.lower():
                ev_2 = next((e for e in evidence_list if "access" in e["name"].lower()), None)

            if ev_1:
                linked_ev_ids.append(ev_1["id"])
            if ev_2:
                linked_ev_ids.append(ev_2["id"])

            conf_report = ConfidenceEngine.calculate_confidence(
                sources=[evidence_map[eid] for eid in linked_ev_ids if eid in evidence_map],
                has_timestamp_conflict=True
            )

            # Build Provenance Chain
            provenance = ProvenanceService.build_chain(
                finding_id=contra.source_a_id,
                title="Statement vs Activity Conflict",
                evidence_records=[evidence_map[eid] for eid in linked_ev_ids if eid in evidence_map]
            )

            finding_payload = {
                "case_id": case_id,
                "kind": "contradiction",
                "title": "Timeline Contradiction: Maya Rao Activity",
                "description": contra.explanation,
                "confidence": conf_report.score * 100.0, # scale to 0-100 percentage
                "severity": "high",
                "evidence_ids": linked_ev_ids,
                "meta": {
                    "claim_a": contra.claim_a,
                    "claim_b": contra.claim_b,
                    "provenance": provenance.model_dump(),
                    "conf_report": conf_report.model_dump()
                }
            }
            res = repo.create_analysis_finding(finding_payload)
            if res:
                generated_findings.append(res)

        # 6b. Process Suspicious Gaps
        for gap in analysis_result.gaps:
            linked_ev_ids = []
            ev_ref = next((e for e in evidence_list if "access" in e["name"].lower()), None)
            if ev_ref:
                linked_ev_ids.append(ev_ref["id"])

            conf_report = ConfidenceEngine.calculate_confidence(
                sources=[evidence_map[eid] for eid in linked_ev_ids if eid in evidence_map]
            )

            provenance = ProvenanceService.build_chain(
                finding_id=gap.before_event_id or "gap",
                title="Suspicious Timeline Gap",
                evidence_records=[evidence_map[eid] for eid in linked_ev_ids if eid in evidence_map]
            )

            finding_payload = {
                "case_id": case_id,
                "kind": "gap",
                "title": f"Timeline Gap: {gap.duration_human} Silence Window",
                "description": gap.explanation,
                "confidence": conf_report.score * 100.0,
                "severity": gap.severity,
                "evidence_ids": linked_ev_ids,
                "meta": {
                    "gap_start": gap.gap_start.isoformat(),
                    "gap_end": gap.gap_end.isoformat(),
                    "provenance": provenance.model_dump(),
                    "conf_report": conf_report.model_dump()
                }
            }
            res = repo.create_analysis_finding(finding_payload)
            if res:
                generated_findings.append(res)

        # 6c. Process Communication Spikes / Anomalies
        incident_comms = [c for c in comm_events if "20:20" <= c["ts"][-14:-5] <= "20:40"]
        if incident_comms:
            linked_ev_ids = list(set(c["evidence_id"] for c in incident_comms if c.get("evidence_id")))
            
            conf_report = ConfidenceEngine.calculate_confidence(
                sources=[evidence_map[eid] for eid in linked_ev_ids if eid in evidence_map]
            )

            provenance = ProvenanceService.build_chain(
                finding_id="comm-spike",
                title="Pre-incident Communication Anomaly",
                evidence_records=[evidence_map[eid] for eid in linked_ev_ids if eid in evidence_map]
            )

            finding_payload = {
                "case_id": case_id,
                "kind": "spike",
                "title": "Suspicious Communication Spike",
                "description": (
                    f"A burst of {len(incident_comms)} messages was exchanged between Kavya Systems "
                    f"and Orion Logistics actors 15 minutes prior to the server room breach."
                ),
                "confidence": conf_report.score * 100.0,
                "severity": "high",
                "evidence_ids": linked_ev_ids,
                "meta": {
                    "provenance": provenance.model_dump(),
                    "conf_report": conf_report.model_dump()
                }
            }
            res = repo.create_analysis_finding(finding_payload)
            if res:
                generated_findings.append(res)

        # 7. Compile trace
        trace = {
            "evidence_processed": len(evidence_list),
            "events_analyzed": len(events),
            "gaps_detected": len(analysis_result.gaps),
            "contradictions_detected": len(analysis_result.contradictions),
            "fused_clusters": len(analysis_result.fused_events),
            "findings_generated": len(generated_findings)
        }

        print(f"Investigation orchestration complete for case {case_id}: {trace}")

        return {
            "case_id": case_id,
            "started_time": datetime.now(timezone.utc).isoformat(),
            "completed_time": datetime.now(timezone.utc).isoformat(),
            "stages": [
                "load_evidence",
                "integrity_check",
                "chronotwin_timeline",
                "event_fusion",
                "contradiction_checks",
                "communication_networks",
                "findings_generation",
                "confidence_engine"
            ],
            "trace": trace,
            "findings": generated_findings,
            "fused_events": [fe.model_dump() for fe in analysis_result.fused_events]
        }
