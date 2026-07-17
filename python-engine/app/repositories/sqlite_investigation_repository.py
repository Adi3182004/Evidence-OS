import os
import sqlite3
import json
import uuid
from datetime import datetime, timezone
from typing import List, Dict, Any
from app.repositories.investigation_repository import InvestigationRepository
from app.core.config import settings

class SQLiteInvestigationRepository(InvestigationRepository):
    """SQLite local persistent database implementation of InvestigationRepository."""

    def __init__(self, db_path: str = None):
        if db_path is None:
            if os.path.isabs(settings.SQLITE_DB_PATH):
                db_path = settings.SQLITE_DB_PATH
            else:
                db_path = os.path.join(os.path.dirname(__file__), "..", "..", settings.SQLITE_DB_PATH)
        
        self.db_path = os.path.abspath(db_path)
        
        # Ensure containing directory exists
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        self._init_db()

    def _get_connection(self):
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        # Enable foreign keys
        conn.execute("PRAGMA foreign_keys = ON;")
        return conn

    def _init_db(self):
        """Initialise tables and schemas for local demo persistent mode."""
        queries = [
            """
            CREATE TABLE IF NOT EXISTS cases (
                id TEXT PRIMARY KEY,
                code TEXT UNIQUE,
                title TEXT,
                description TEXT,
                priority TEXT,
                owner_id TEXT,
                status TEXT,
                created_at TEXT
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS evidence (
                id TEXT PRIMARY KEY,
                case_id TEXT,
                name TEXT,
                kind TEXT,
                hash TEXT,
                size INTEGER,
                storage_path TEXT,
                ai_summary TEXT,
                metadata TEXT, -- JSON text
                created_at TEXT,
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS timeline_events (
                id TEXT PRIMARY KEY,
                case_id TEXT,
                ts TEXT,
                title TEXT,
                kind TEXT,
                actor TEXT,
                location TEXT,
                description TEXT,
                confidence REAL,
                linked_files TEXT, -- JSON list text
                created_at TEXT,
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS communication_events (
                id TEXT PRIMARY KEY,
                case_id TEXT,
                evidence_id TEXT,
                sender TEXT,
                recipients TEXT, -- JSON list text
                channel TEXT,
                ts TEXT,
                message_text TEXT,
                subject TEXT,
                duration TEXT,
                audio_url TEXT,
                created_at TEXT,
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
                FOREIGN KEY (evidence_id) REFERENCES evidence(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS people (
                id TEXT PRIMARY KEY,
                case_id TEXT,
                name TEXT,
                email TEXT,
                role TEXT,
                risk INTEGER,
                created_at TEXT,
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS organizations (
                id TEXT PRIMARY KEY,
                case_id TEXT,
                name TEXT,
                type TEXT,
                risk INTEGER,
                created_at TEXT,
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS vehicles (
                id TEXT PRIMARY KEY,
                case_id TEXT,
                plate TEXT,
                owner TEXT,
                sightings INTEGER,
                created_at TEXT,
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS locations (
                id TEXT PRIMARY KEY,
                case_id TEXT,
                name TEXT,
                address TEXT,
                lat REAL,
                lng REAL,
                created_at TEXT,
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS relationships (
                id TEXT PRIMARY KEY,
                case_id TEXT,
                source_type TEXT,
                source_id TEXT,
                target_type TEXT,
                target_id TEXT,
                label TEXT,
                confidence REAL,
                created_at TEXT,
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS analysis_findings (
                id TEXT PRIMARY KEY,
                case_id TEXT,
                kind TEXT,
                title TEXT,
                description TEXT,
                confidence REAL,
                severity TEXT,
                evidence_ids TEXT, -- JSON list text
                meta TEXT, -- JSON text
                created_at TEXT,
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS custody_events (
                id TEXT PRIMARY KEY,
                evidence_id TEXT,
                case_id TEXT,
                actor_id TEXT,
                verb TEXT,
                note TEXT,
                hash_match INTEGER, -- boolean 0/1
                created_at TEXT,
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
                FOREIGN KEY (evidence_id) REFERENCES evidence(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS entity_resolution_candidates (
                id TEXT PRIMARY KEY,
                case_id TEXT,
                entity_a_id TEXT,
                entity_a_kind TEXT,
                entity_a_label TEXT,
                entity_b_id TEXT,
                entity_b_kind TEXT,
                entity_b_label TEXT,
                match_score REAL,
                signals TEXT, -- JSON text
                conflicts TEXT, -- JSON text
                decision TEXT DEFAULT 'pending',
                decided_by TEXT,
                decided_at TEXT,
                created_at TEXT,
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS assistant_conversations (
                id TEXT PRIMARY KEY,
                user_id TEXT,
                case_id TEXT,
                title TEXT,
                created_at TEXT,
                updated_at TEXT,
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE SET NULL
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS assistant_messages (
                id TEXT PRIMARY KEY,
                conversation_id TEXT,
                role TEXT,
                content TEXT,
                sources TEXT, -- JSON text
                created_at TEXT,
                FOREIGN KEY (conversation_id) REFERENCES assistant_conversations(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS processing_jobs (
                id TEXT PRIMARY KEY,
                case_id TEXT,
                status TEXT,
                error_message TEXT,
                created_at TEXT,
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS reports (
                id TEXT PRIMARY KEY,
                case_id TEXT,
                title TEXT,
                status TEXT,
                summary TEXT,
                file_path TEXT,
                created_at TEXT,
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS profiles (
                id TEXT PRIMARY KEY,
                display_name TEXT,
                organization TEXT,
                email TEXT,
                created_at TEXT
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS case_members (
                case_id TEXT,
                user_id TEXT,
                role TEXT,
                created_at TEXT,
                PRIMARY KEY (case_id, user_id),
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS local_auth_users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE,
                password_hash TEXT,
                salt TEXT,
                display_name TEXT,
                organization TEXT,
                created_at TEXT
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS detections (
                id TEXT PRIMARY KEY,
                case_id TEXT,
                evidence_id TEXT,
                kind TEXT,
                label TEXT,
                confidence REAL,
                bbox TEXT,
                linked_entity_id TEXT,
                linked_entity_type TEXT,
                metadata TEXT,
                created_at TEXT,
                FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
                FOREIGN KEY (evidence_id) REFERENCES evidence(id) ON DELETE CASCADE
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS audit_log (
                id TEXT PRIMARY KEY,
                actor_id TEXT,
                verb TEXT,
                target TEXT,
                case_id TEXT,
                metadata TEXT, -- JSON text
                created_at TEXT
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS notifications (
                id TEXT PRIMARY KEY,
                user_id TEXT,
                kind TEXT,
                title TEXT,
                body TEXT,
                case_id TEXT,
                read INTEGER DEFAULT 0, -- boolean 0/1
                created_at TEXT
            );
            """
        ]
        with self._get_connection() as conn:
            for q in queries:
                conn.execute(q)
            conn.commit()

    def get_case(self, case_id: str) -> Dict[str, Any]:
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM cases WHERE id = ? OR code = ?", (case_id, case_id))
            row = cursor.fetchone()
            return dict(row) if row else {}

    def case_exists(self, code: str) -> bool:
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT id FROM cases WHERE code = ?", (code,))
            return cursor.fetchone() is not None

    def load_evidence(self, case_id: str) -> List[Dict[str, Any]]:
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM evidence WHERE case_id = ?", (case_id,))
            rows = cursor.fetchall()
            results = []
            for r in rows:
                item = dict(r)
                if item.get("metadata"):
                    try:
                        item["metadata"] = json.loads(item["metadata"])
                    except Exception:
                        pass
                results.append(item)
            return results

    def load_timeline_events(self, case_id: str) -> List[Dict[str, Any]]:
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM timeline_events WHERE case_id = ? ORDER BY ts", (case_id,))
            rows = cursor.fetchall()
            results = []
            for r in rows:
                item = dict(r)
                if item.get("linked_files"):
                    try:
                        item["linked_files"] = json.loads(item["linked_files"])
                    except Exception:
                        pass
                results.append(item)
            return results

    def load_communication_events(self, case_id: str) -> List[Dict[str, Any]]:
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM communication_events WHERE case_id = ? ORDER BY ts", (case_id,))
            rows = cursor.fetchall()
            results = []
            for r in rows:
                item = dict(r)
                if item.get("recipients"):
                    try:
                        item["recipients"] = json.loads(item["recipients"])
                    except Exception:
                        pass
                results.append(item)
            return results

    def delete_analysis_findings(self, case_id: str) -> None:
        with self._get_connection() as conn:
            conn.execute("DELETE FROM analysis_findings WHERE case_id = ?", (case_id,))
            conn.commit()

    def create_analysis_finding(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        if "id" not in payload:
            payload["id"] = str(uuid.uuid4())
        
        insert_payload = payload.copy()
        # Serialize fields to JSON strings
        if "evidence_ids" in insert_payload and not isinstance(insert_payload["evidence_ids"], str):
            insert_payload["evidence_ids"] = json.dumps(insert_payload["evidence_ids"])
        if "meta" in insert_payload and not isinstance(insert_payload["meta"], str):
            insert_payload["meta"] = json.dumps(insert_payload["meta"])
        
        if "created_at" not in insert_payload:
            insert_payload["created_at"] = datetime.now(timezone.utc).isoformat()

        columns = list(insert_payload.keys())
        values = [insert_payload[c] for c in columns]
        placeholders = ",".join(["?"] * len(columns))
        query = f"INSERT INTO analysis_findings ({','.join(columns)}) VALUES ({placeholders})"

        with self._get_connection() as conn:
            conn.execute(query, values)
            conn.commit()
            
        return payload
