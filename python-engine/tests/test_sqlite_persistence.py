import os
import tempfile
import sqlite3
import pytest
from app.repositories.sqlite_investigation_repository import SQLiteInvestigationRepository
from app.core.sqlite_supabase_client import SQLiteSupabaseClient
from app.services.investigation_orchestrator import InvestigationOrchestrator
from app.services.video.video_service import VideoProcessor
from scripts.seed_case_zero import seed_case_zero
from app.core.config import settings

@pytest.fixture
def temp_db_path():
    fd, path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    yield path
    if os.path.exists(path):
        try:
            os.remove(path)
        except Exception:
            pass

def test_sqlite_schema_initialization(temp_db_path):
    """Verify that SQLite schema tables are correctly initialized."""
    repo = SQLiteInvestigationRepository(temp_db_path)
    
    # Assert connection and schema table presence
    conn = sqlite3.connect(temp_db_path)
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
    tables = [r[0] for r in cursor.fetchall()]
    conn.close()
    
    expected_tables = [
        "cases", "evidence", "timeline_events", "communication_events",
        "people", "organizations", "vehicles", "locations", "relationships",
        "analysis_findings", "custody_events", "entity_resolution_candidates",
        "reports", "assistant_conversations", "assistant_messages"
    ]
    for table in expected_tables:
        assert table in tables, f"Expected table {table} not found in SQLite master database schema"

def test_sqlite_seeder_and_idempotency(temp_db_path):
    """Verify seeder execution and idempotency against real SQLite db."""
    db_client = SQLiteSupabaseClient(temp_db_path)
    
    # First seed run
    case_id_1 = seed_case_zero(db=db_client, dry_run=False)
    assert case_id_1 is not None
    
    conn = sqlite3.connect(temp_db_path)
    cursor = conn.cursor()
    
    cursor.execute("SELECT count(*) FROM cases WHERE id = ?;", (case_id_1,))
    assert cursor.fetchone()[0] == 1
    
    cursor.execute("SELECT count(*) FROM evidence WHERE case_id = ?;", (case_id_1,))
    assert cursor.fetchone()[0] == 5
    
    cursor.execute("SELECT count(*) FROM timeline_events WHERE case_id = ?;", (case_id_1,))
    assert cursor.fetchone()[0] == 5
    
    # Run seeder a second time (idempotency check)
    case_id_2 = seed_case_zero(db=db_client, dry_run=False)
    assert case_id_1 == case_id_2
    
    # Assert counts remain identical
    cursor.execute("SELECT count(*) FROM cases WHERE id = ?;", (case_id_1,))
    assert cursor.fetchone()[0] == 1
    
    cursor.execute("SELECT count(*) FROM evidence WHERE case_id = ?;", (case_id_1,))
    assert cursor.fetchone()[0] == 5
    
    cursor.execute("SELECT count(*) FROM timeline_events WHERE case_id = ?;", (case_id_1,))
    assert cursor.fetchone()[0] == 5
    
    conn.close()

def test_sqlite_orchestrator_run_and_reset(temp_db_path):
    """Verify that orchestrator runs successfully on SQLite, persists findings and provenance, and reset works correctly."""
    # Temporarily set EVIDENCEOS_MODE setting to local_demo
    original_mode = settings.EVIDENCEOS_MODE
    settings.EVIDENCEOS_MODE = "local_demo"
    
    db_client = SQLiteSupabaseClient(temp_db_path)
    case_id = seed_case_zero(db=db_client, dry_run=False)
    
    try:
        # Run orchestrator
        result = InvestigationOrchestrator.run_investigation(case_id, db=db_client)
        assert result is not None
        assert result["case_id"] == case_id
        
        # Verify findings persisted
        conn = sqlite3.connect(temp_db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT count(*) FROM analysis_findings WHERE case_id = ?;", (case_id,))
        findings_count = cursor.fetchone()[0]
        assert findings_count > 0, "No analysis findings were persisted in SQLite database"
        
        # Rerun to verify idempotency / determinism
        result_rerun = InvestigationOrchestrator.run_investigation(case_id, db=db_client)
        cursor.execute("SELECT count(*) FROM analysis_findings WHERE case_id = ?;", (case_id,))
        assert cursor.fetchone()[0] == findings_count, "Rerun should replace/clean findings idempotently"
        
        # Reset case Zero
        repo = SQLiteInvestigationRepository(temp_db_path)
        repo.delete_analysis_findings(case_id)
        cursor.execute("SELECT count(*) FROM analysis_findings WHERE case_id = ?;", (case_id,))
        assert cursor.fetchone()[0] == 0, "Reset findings failed to clear analysis findings"
        
        # Verify source records remain preserved
        cursor.execute("SELECT count(*) FROM evidence WHERE case_id = ?;", (case_id,))
        assert cursor.fetchone()[0] == 5
        
        conn.close()
    finally:
        settings.EVIDENCEOS_MODE = original_mode

def test_opencv_motion_detection():
    """Verify OpenCV background subtraction and motion aggregation."""
    video_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "app", "datasets", "case_zero", "server_room_cctv.mp4"))
    if not os.path.exists(video_path):
        pytest.skip("Synthetic server_room_cctv.mp4 not found on disk")
        
    result = VideoProcessor.process_video_file(video_path, sample_interval=1.0)
    assert result["metadata"]["width"] == 320
    assert result["metadata"]["height"] == 240
    assert result["keyframe_count"] > 0
    assert "activity_windows" in result
    assert len(result["activity_windows"]) > 0


def test_schema_aware_orderby_fallback(temp_db_path):
    """Verify that ordering by updated_at on a table without that column falls back to created_at."""
    from app.core.sqlite_supabase_client import SQLiteSupabaseClient
    db_client = SQLiteSupabaseClient(temp_db_path)
    # Seed the database so tables exist
    seed_case_zero(db=db_client, dry_run=False)

    # Building an order query on `cases` (which has created_at, not updated_at)
    builder = db_client.table("cases").select("id").order("updated_at", descending=True)

    # The generated _order_by should reference created_at, not updated_at
    assert builder._order_by is not None, "Order expression should not be None"
    assert "created_at" in builder._order_by, (
        f"Expected fallback to created_at but got: {builder._order_by}"
    )

    # Execute the query to ensure it does not raise a SQLite error
    result = builder.execute()
    assert result.error is None, f"Query raised an error: {result.error}"
    assert isinstance(result.data, list)


def test_schema_aware_orderby_no_date_column(temp_db_path):
    """Verify ordering by updated_at on a table with neither updated_at nor created_at omits ORDER BY."""
    import sqlite3 as _sqlite3
    conn = _sqlite3.connect(temp_db_path)
    conn.execute("CREATE TABLE IF NOT EXISTS no_date_table (id TEXT PRIMARY KEY, name TEXT);")
    conn.execute("INSERT INTO no_date_table VALUES ('r1', 'TestRow');")
    conn.commit()
    conn.close()

    from app.core.sqlite_supabase_client import SQLitePostgrestBuilder
    builder = SQLitePostgrestBuilder("no_date_table", temp_db_path)
    builder.select("id").order("updated_at", descending=True)

    # When neither updated_at nor created_at is present, _order_by must be None
    assert builder._order_by is None, (
        f"Expected None order expression for table with no date columns, got: {builder._order_by}"
    )

