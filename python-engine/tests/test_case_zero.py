import os
import json
import pytest
from datetime import datetime, timezone, timedelta
from unittest.mock import MagicMock, patch

from app.core.config import settings
from app.services.timeline.chronotwin import analyze_timeline, fuse_timeline_events, detect_advanced_contradictions
from app.services.confidence_service import ConfidenceEngine
from app.services.provenance_service import ProvenanceService
from app.services.investigation_orchestrator import InvestigationOrchestrator
from scripts.seed_case_zero import seed_case_zero

def test_case_zero_manifest_validation():
    """Verify that the Case Zero manifest exists, is valid JSON, and matches schemas."""
    manifest_path = os.path.join(os.path.dirname(__file__), "..", "app", "datasets", "case_zero", "manifest.json")
    assert os.path.exists(manifest_path)
    
    with open(manifest_path, "r", encoding="utf-8") as f:
        data = json.load(f)
        
    assert "case" in data
    assert "entities" in data
    assert "evidence" in data
    
    assert data["case"]["code"] == "CASE-ZERO"
    assert len(data["entities"]) > 0
    assert len(data["evidence"]) > 0

def test_invalid_manifest_fails_validation():
    """Verify that validator detects invalid manifests (duplicate IDs, broken hashes)."""
    from scripts.validate_manifest import validate_manifest_file
    
    # Create a temp invalid manifest file
    invalid_data = {
        "case": {"code": "INVALID-TEST"},
        "entities": [
            {"id": "duplicate-id", "kind": "person", "label": "Alice"},
            {"id": "duplicate-id", "kind": "org", "label": "Alice Corp"}
        ],
        "evidence": [
            {"id": "ev-1", "name": "bad_hash.csv", "kind": "spreadsheet", "hash": "badhashval", "content": "col1,col2\nval1,val2"}
        ]
    }
    
    base_dir = os.path.dirname(os.path.dirname(__file__))
    temp_path = os.path.join(base_dir, "app", "datasets", "case_zero", "temp_invalid_manifest.json")
    with open(temp_path, "w", encoding="utf-8") as f:
        json.dump(invalid_data, f)
        
    try:
        success, errors = validate_manifest_file(temp_path)
        assert not success
        assert any("Duplicate entity ID" in err or "Checksum mismatch" in err for err in errors)
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)

def test_event_fusion():
    """Verify that events within the time window fuse into a single cluster."""
    events = [
        {"id": "ev1", "ts": "2026-07-08T20:41:00Z", "title": "Badge swipe", "actor": "Maya Rao"},
        {"id": "ev2", "ts": "2026-07-08T20:41:45Z", "title": "CCTV log entry", "actor": "Maya Rao"},
        {"id": "ev3", "ts": "2026-07-08T20:49:00Z", "title": "Lobby exit", "actor": "Maya Rao"}
    ]
    
    fused = fuse_timeline_events(events, window_minutes=2.0)
    assert len(fused) == 1
    assert fused[0].event_type == "activity_cluster"
    assert len(fused[0].contributing_sources) == 2
    assert "ev1" in fused[0].contributing_sources
    assert "ev2" in fused[0].contributing_sources

def test_advanced_contradictions():
    """Verify that statement and activity contradictions are accurately flagged."""
    events = [
        {
            "id": "email-id",
            "ts": "2026-07-08T19:45:00Z",
            "title": "Email leaving the office",
            "actor": "Maya Rao",
            "description": "I am leaving the office now (around 19:30)."
        },
        {
            "id": "access-id",
            "ts": "2026-07-08T20:41:00Z",
            "title": "Access Log Entry",
            "actor": "Maya Rao",
            "location": "Main Server Room",
            "description": "Badge swipe recorded."
        }
    ]
    
    contradictions = detect_advanced_contradictions(events)
    assert len(contradictions) >= 1
    assert contradictions[0].contradiction_type == "statement_versus_activity"
    assert contradictions[0].source_a_id == "email-id"
    assert contradictions[0].source_b_id == "access-id"

def test_confidence_engine():
    """Verify explainable confidence scoring, penalties, and bands."""
    # Test high confidence
    sources = [
        {"id": "s1", "kind": "spreadsheet", "hash": "h1"},
        {"id": "s2", "kind": "email", "hash": "h2"}
    ]
    report = ConfidenceEngine.calculate_confidence(
        sources=sources,
        has_timestamp_conflict=False
    )
    assert report.score >= 0.70
    assert report.band in ["high", "very_high"]
    
    # Test penalty impact
    report_penalty = ConfidenceEngine.calculate_confidence(
        sources=sources,
        has_timestamp_conflict=True
    )
    assert report_penalty.score < report.score

def test_provenance_service():
    """Verify cryptographic DNA provenance chain generation."""
    evidence_records = [
        {"id": "e1", "name": "access_log.csv", "kind": "spreadsheet", "hash": "sha-badge-123"}
    ]
    
    chain = ProvenanceService.build_chain(
        finding_id="find-uuid",
        title="Access breach",
        evidence_records=evidence_records
    )
    
    assert chain.finding_id == "find-uuid"
    assert len(chain.sources) == 1
    assert chain.sources[0].hash == "sha-badge-123"
    assert len(chain.steps) > 0

@patch("app.core.supabase_client.get_supabase")
def test_seeder_idempotency_dry_run(mock_get_supabase):
    """Verify seeder runs without error in dry-run mode."""
    mock_db = MagicMock()
    mock_get_supabase.return_value = mock_db
    
    mock_db.table().select().eq().execute.return_value = MagicMock(data=[])
    mock_db.table().select().limit().execute.return_value = MagicMock(data=[])
    
    # Run seeder dry run
    case_id = seed_case_zero(db=mock_db, dry_run=True)
    assert case_id is None

def test_seeder_real_run_and_idempotency_mocked():
    """Verify seeder real run performs insertions and second run triggers cleanup (idempotence)."""
    mock_db = MagicMock()
    
    # Store mocked tables so we can assert on them later
    mock_tables = {}
    
    def mock_table_factory(name):
        if name in mock_tables:
            return mock_tables[name]
        
        mock_builder = MagicMock()
        # Default execute mock
        mock_builder.insert.return_value.execute.return_value = MagicMock(data=[])
        mock_builder.select.return_value.eq.return_value.execute.return_value = MagicMock(data=[])
        mock_builder.delete.return_value.eq.return_value.execute.return_value = MagicMock(data=[])
        mock_builder.delete.return_value.eq.return_value.delete.return_value.execute.return_value = MagicMock(data=[])
        
        # Specific tables
        if name == "cases":
            # For insert, return case-uuid
            mock_builder.insert.return_value.execute.return_value = MagicMock(data=[{"id": "case-uuid"}])
            # For select, return empty list by default (case doesn't exist)
            mock_builder.select.return_value.eq.return_value.execute.return_value = MagicMock(data=[])
        elif name == "evidence":
            mock_builder.insert.return_value.execute.return_value = MagicMock(data=[{"id": "ev-uuid"}])
        elif name == "people":
            mock_builder.insert.return_value.execute.return_value = MagicMock(data=[{"id": "p-uuid"}])
        elif name == "organizations":
            mock_builder.insert.return_value.execute.return_value = MagicMock(data=[{"id": "o-uuid"}])
        elif name == "vehicles":
            mock_builder.insert.return_value.execute.return_value = MagicMock(data=[{"id": "v-uuid"}])
        elif name == "locations":
            mock_builder.insert.return_value.execute.return_value = MagicMock(data=[{"id": "l-uuid"}])
        elif name == "profiles":
            mock_builder.select.return_value.limit.return_value.execute.return_value = MagicMock(data=[{"id": "user-uuid"}])
            
        mock_tables[name] = mock_builder
        return mock_builder

    mock_db.table.side_effect = mock_table_factory

    # Exec first run
    case_id_1 = seed_case_zero(db=mock_db, dry_run=False)
    assert case_id_1 == "case-uuid"
    
    # Verify cases insert was called
    mock_tables["cases"].insert.assert_called_once()
    
    # Reset table mock definitions for second run (idempotency check)
    mock_db.reset_mock()
    mock_tables.clear()
    
    # Configure factory for second run (case already exists!)
    def mock_table_factory_2(name):
        if name in mock_tables:
            return mock_tables[name]
        
        mock_builder = MagicMock()
        mock_builder.delete.return_value.eq.return_value.execute.return_value = MagicMock(data=[])
        mock_builder.upsert.return_value.execute.return_value = MagicMock(data=[])
        
        if name == "cases":
            # For select, return existing case
            mock_builder.select.return_value.eq.return_value.execute.return_value = MagicMock(data=[{"id": "case-uuid"}])
        elif name == "evidence":
            mock_builder.insert.return_value.execute.return_value = MagicMock(data=[{"id": "ev-uuid"}])
        elif name == "people":
            mock_builder.insert.return_value.execute.return_value = MagicMock(data=[{"id": "p-uuid"}])
        elif name == "organizations":
            mock_builder.insert.return_value.execute.return_value = MagicMock(data=[{"id": "o-uuid"}])
        elif name == "vehicles":
            mock_builder.insert.return_value.execute.return_value = MagicMock(data=[{"id": "v-uuid"}])
        elif name == "locations":
            mock_builder.insert.return_value.execute.return_value = MagicMock(data=[{"id": "l-uuid"}])
        elif name == "profiles":
            mock_builder.select.return_value.limit.return_value.execute.return_value = MagicMock(data=[{"id": "user-uuid"}])
            
        mock_tables[name] = mock_builder
        return mock_builder

    mock_db.table.side_effect = mock_table_factory_2
    
    # Exec second run
    case_id_2 = seed_case_zero(db=mock_db, dry_run=False)
    assert case_id_2 == "case-uuid"
    
    # Verify cleanup delete actions were executed
    mock_tables["timeline_events"].delete.assert_called_once()
    mock_tables["evidence"].delete.assert_called_once()
    # Verify cases insert was NOT called on second run (idempotence!)
    assert "insert" not in mock_tables["cases"].method_calls

def test_investigation_orchestrator_execution():
    """Verify that the InvestigationOrchestrator executes the complete end-to-end Case Zero pipeline."""
    mock_db = MagicMock()
    
    # Define realistic Case Zero database mock data
    evidence_data = [
        {"id": "e-access-log", "name": "access_log.csv", "kind": "spreadsheet", "hash": "61a83f31407386657ddd9078555d7d7c116a65df4b69fe76db4908cc37f6a14e", "content": "timestamp,badge_id,actor,action,location\n2026-07-08 08:30:00,B-102,Arjun Mehta,entry,Main Lobby\n2026-07-08 19:30:00,B-105,Maya Rao,exit,Main Lobby\n2026-07-08 20:41:00,B-105,Maya Rao,entry,Main Server Room\n2026-07-08 21:15:00,B-105,Maya Rao,exit,Main Lobby"},
        {"id": "e-email-export", "name": "emails_export.json", "kind": "email", "hash": "bf599739a1b3e5e87771407de3ca0054df50332b9a97fb128a944aaa73d463cb", "content": "[\n  {\n    \"sender\": \"maya.rao@kavyasystems.com\",\n    \"recipients\": [\"arjun.mehta@kavyasystems.com\"],\n    \"subject\": \"Leaving for the dayVerification\",\n    \"ts\": \"2026-07-08T19:45:00Z\",\n    \"body\": \"Hi Arjun, I've completed the audit. I am leaving the office now (around 19:30) and won't be back until tomorrow morning.\"\n  }\n]"},
        {"id": "e-chat-export", "name": "chats_export.json", "kind": "email", "hash": "3969c61769f07f2bd9a599e71580d6e6dc04552ff745bf16484c6ea9db722b65", "content": "[\n  {\n    \"sender\": \"neel.kapoor@orionlogistics.com\",\n    \"recipients\": [\"maya.rao@kavyasystems.com\"],\n    \"ts\": \"2026-07-08T20:25:00Z\",\n    \"body\": \"The ledger needs to be cleared. Meet me at the server entry. I'll be in vehicle MH-00-XX-0000.\"\n  },\n  {\n    \"sender\": \"maya.rao@kavyasystems.com\",\n    \"recipients\": [\"neel.kapoor@orionlogistics.com\"],\n    \"ts\": \"2026-07-08T20:30:00Z\",\n    \"body\": \"Understood. I am heading back in. Keep the engine running.\"\n  }\n]"},
        {"id": "e-memo-pdf", "name": "Financial_Ledger_Memo.pdf", "kind": "pdf", "hash": "3dacf15adc06d69eb8c7af52b45a69c9620ef30c07e975d187657577b2ff6640", "content": "MEMORANDUM\nBalance adjusted by $500,000 for Orion Logistics, referencing vehicle plate MH-00-XX-0000."}
    ]
    
    timeline_events_data = [
        {"id": "t-1", "ts": "2026-07-08T08:30:00Z", "title": "Access Log: Arjun Mehta entry", "kind": "access", "actor": "Arjun Mehta", "location": "Main Lobby", "description": "Badge swipe B-102"},
        {"id": "t-2", "ts": "2026-07-08T19:30:00Z", "title": "Access Log: Maya Rao exit", "kind": "access", "actor": "Maya Rao", "location": "Main Lobby", "description": "Badge swipe B-105"},
        # Statement claim
        {"id": "t-stmt", "ts": "2026-07-08T19:45:00Z", "title": "Email Statement: Maya Rao leaving", "kind": "note", "actor": "Maya Rao", "location": "Remote", "description": "Maya claims in email she left the office at 19:30"},
        # Unauthorized entry
        {"id": "t-3", "ts": "2026-07-08T20:41:00Z", "title": "Access Log: Maya Rao entry", "kind": "access", "actor": "Maya Rao", "location": "Main Server Room", "description": "Badge swipe B-105"},
        {"id": "t-4", "ts": "2026-07-08T21:15:00Z", "title": "Access Log: Maya Rao exit", "kind": "access", "actor": "Maya Rao", "location": "Main Lobby", "description": "Badge swipe B-105"}
    ]
    
    communication_events_data = [
        {"case_id": "case-zero-uuid", "evidence_id": "e-chat-export", "sender": "neel.kapoor@orionlogistics.com", "recipients": ["maya.rao@kavyasystems.com"], "channel": "chat", "ts": "2026-07-08T20:25:00Z", "message_text": "The ledger needs to be cleared. Meet me at the server entry."},
        {"case_id": "case-zero-uuid", "evidence_id": "e-chat-export", "sender": "maya.rao@kavyasystems.com", "recipients": ["neel.kapoor@orionlogistics.com"], "channel": "chat", "ts": "2026-07-08T20:30:00Z", "message_text": "Understood. I am heading back in."},
        {"case_id": "case-zero-uuid", "evidence_id": "e-email-export", "sender": "maya.rao@kavyasystems.com", "recipients": ["arjun.mehta@kavyasystems.com"], "channel": "email", "ts": "2026-07-08T19:45:00Z", "subject": "Leaving for the day", "message_text": "Hi Arjun, I am leaving the office now"}
    ]

    # Mock table builders
    mock_tables = {}
    def mock_table_factory(name):
        if name in mock_tables:
            return mock_tables[name]
        
        mock_builder = MagicMock()
        mock_tables[name] = mock_builder
        return mock_builder

    mock_db.table.side_effect = mock_table_factory
    
    # Configure select mocks
    mock_tables["evidence"] = MagicMock()
    mock_tables["evidence"].select.return_value.eq.return_value.execute.return_value = MagicMock(data=evidence_data)
    
    mock_tables["timeline_events"] = MagicMock()
    mock_tables["timeline_events"].select.return_value.eq.return_value.execute.return_value = MagicMock(data=timeline_events_data)
    
    mock_tables["communication_events"] = MagicMock()
    mock_tables["communication_events"].select.return_value.eq.return_value.execute.return_value = MagicMock(data=communication_events_data)
    
    mock_tables["analysis_findings"] = MagicMock()
    mock_tables["analysis_findings"].delete.return_value.eq.return_value.execute.return_value = MagicMock(data=[])
    mock_tables["analysis_findings"].insert.return_value.execute.return_value = MagicMock(data=[{"id": "finding-uuid"}])

    # Run the orchestrator
    result = InvestigationOrchestrator.run_investigation("case-zero-uuid", db=mock_db)
    
    # Assert result structure and contents
    assert result["case_id"] == "case-zero-uuid"
    assert "load_evidence" in result["stages"]
    assert "chronotwin_timeline" in result["stages"]
    assert "confidence_engine" in result["stages"]
    
    trace = result["trace"]
    assert trace["evidence_processed"] == 4
    assert trace["events_analyzed"] == 5
    assert trace["gaps_detected"] > 0
    assert trace["contradictions_detected"] > 0
    assert trace["findings_generated"] > 0
    
    # Verify database calls
    mock_tables["analysis_findings"].delete.assert_called_once()
    assert mock_tables["analysis_findings"].insert.call_count > 0

