import sqlite3
import os
import json
import uuid
from typing import List, Dict, Any
from app.core.config import settings

class SQLiteExecuteResult:
    def __init__(self, data: List[Dict[str, Any]], error=None):
        self.data = data
        self.error = error

class SQLitePostgrestBuilder:
    def __init__(self, table_name: str, db_path: str):
        self.table_name = table_name
        self.db_path = db_path
        self._select_cols = "*"
        self._eq_conditions = {}
        self._order_by = None
        self._limit = None
        self._not_conditions = {}
        self._is_conditions = {}
        self._in_conditions = {}
        self._or_condition = None
        self._insert_data = None
        self._update_data = None
        self._delete_flag = False
        self._single_flag = False

    def select(self, columns: str = "*"):
        self._select_cols = columns
        return self

    def eq(self, column: str, value: Any):
        self._eq_conditions[column] = value
        return self

    def not_(self):
        # We can mock a not_ subbuilder
        return self

    def is_(self, column: str, value: Any):
        self._is_conditions[column] = value
        return self

    def or_(self, filter_str: str):
        self._or_condition = filter_str
        return self

    # Tables known to have an updated_at column in the SQLite schema
    _TABLES_WITH_UPDATED_AT = frozenset({"assistant_conversations"})

    def order(self, column: str, descending: bool = False):
        col = column
        # Schema-aware mapping: only fallback if the column is known absent from the table schema
        if col == "updated_at" and self.table_name not in self._TABLES_WITH_UPDATED_AT:
            # Verify dynamically via PRAGMA in case schema evolved
            try:
                conn = sqlite3.connect(self.db_path)
                cursor = conn.cursor()
                cursor.execute(f"PRAGMA table_info({self.table_name})")
                columns_in_table = {row[1] for row in cursor.fetchall()}
                conn.close()
                if "updated_at" not in columns_in_table:
                    if "created_at" in columns_in_table:
                        col = "created_at"
                    else:
                        # No date column at all — omit ordering
                        self._order_by = None
                        return self
            except Exception:
                # If PRAGMA fails (e.g. table doesn't exist yet), fall back to created_at
                col = "created_at"
        self._order_by = f"{col} {'DESC' if descending else 'ASC'}"
        return self

    def limit(self, limit: int):
        self._limit = limit
        return self

    def in_(self, column: str, values: List[Any]):
        self._in_conditions[column] = values
        return self

    def insert(self, data: Any):
        self._insert_data = data
        return self

    def upsert(self, data: Any):
        # Implement upsert as insert/replace
        self._insert_data = data
        return self

    def update(self, data: Any):
        self._update_data = data
        return self

    def delete(self):
        self._delete_flag = True
        return self

    def single(self):
        self._single_flag = True
        return self

    def execute(self) -> SQLiteExecuteResult:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()

        try:
            # 1. INSERT OPERATION
            if self._insert_data is not None:
                rows = self._insert_data if isinstance(self._insert_data, list) else [self._insert_data]
                inserted_rows = []
                for row in rows:
                    row_copy = row.copy()
                    if "id" not in row_copy:
                        row_copy["id"] = str(uuid.uuid4())
                    
                    # Convert objects/lists to JSON strings
                    for key, val in row_copy.items():
                        if isinstance(val, (dict, list)):
                            row_copy[key] = json.dumps(val)
                    
                    cols = list(row_copy.keys())
                    vals = [row_copy[c] for c in cols]
                    placeholders = ",".join(["?"] * len(cols))
                    query = f"INSERT OR REPLACE INTO {self.table_name} ({','.join(cols)}) VALUES ({placeholders})"
                    cursor.execute(query, vals)
                    
                    # Read back row
                    cursor.execute(f"SELECT * FROM {self.table_name} WHERE id = ?", (row_copy["id"],))
                    back = cursor.fetchone()
                    if back:
                        inserted_rows.append(self._deserialize_row(dict(back)))
                conn.commit()
                return SQLiteExecuteResult(inserted_rows)

            # 2. UPDATE OPERATION
            if self._update_data is not None:
                # Get actual columns of self.table_name dynamically
                cursor.execute(f"PRAGMA table_info({self.table_name})")
                real_cols = {r[1] for r in cursor.fetchall()}
                
                # Resolve where clause
                where_clauses, where_vals = self._build_where(real_cols)
                set_clauses = []
                set_vals = []
                update_copy = self._update_data.copy()
                for key, val in update_copy.items():
                    if key in real_cols:
                        set_clauses.append(f"{key} = ?")
                        if isinstance(val, (dict, list)):
                            set_vals.append(json.dumps(val))
                        else:
                            set_vals.append(val)
                
                query = f"UPDATE {self.table_name} SET {','.join(set_clauses)}"
                if where_clauses:
                    query += f" WHERE {' AND '.join(where_clauses)}"
                
                cursor.execute(query, set_vals + where_vals)
                conn.commit()
                return SQLiteExecuteResult([])

            # 3. DELETE OPERATION
            if self._delete_flag:
                cursor.execute(f"PRAGMA table_info({self.table_name})")
                real_cols = {r[1] for r in cursor.fetchall()}
                
                where_clauses, where_vals = self._build_where(real_cols)
                query = f"DELETE FROM {self.table_name}"
                if where_clauses:
                    query += f" WHERE {' AND '.join(where_clauses)}"
                cursor.execute(query, where_vals)
                conn.commit()
                return SQLiteExecuteResult([])

            # 4. SELECT OPERATION
            # Get actual columns of self.table_name dynamically
            cursor.execute(f"PRAGMA table_info({self.table_name})")
            real_cols = {r[1] for r in cursor.fetchall()}

            # Parse relation joins in select_cols
            select_cols = self._select_cols
            joins = []
            import re
            
            # Simple parser for relation select e.g. "*, cases(code, title)" or "cases(code)"
            relation_matches = re.findall(r"(\w+)\(([^)]+)\)", select_cols)
            for rel, fields_str in relation_matches:
                fields = [f.strip() for f in fields_str.split(",")]
                fk = "case_id" if rel == "cases" else ("evidence_id" if rel == "evidence" else f"{rel}_id")
                joins.append({"relation": rel, "fields": fields, "fk": fk})
                # Remove from SQL select columns string
                select_cols = re.sub(r",?\s*\w+\([^)]+\)", "", select_cols)
            
            if select_cols.strip() == "*":
                query_select = "*"
            else:
                parts = [p.strip() for p in select_cols.split(",")]
                final_parts = []
                for p in parts:
                    if not p:
                        continue
                    if p in real_cols:
                        final_parts.append(p)
                    else:
                        final_parts.append(f"NULL AS {p}")
                query_select = ",".join(final_parts) if final_parts else "*"

            query = f"SELECT {query_select} FROM {self.table_name}"
            where_clauses, where_vals = self._build_where(real_cols)
            if where_clauses:
                query += f" WHERE {' AND '.join(where_clauses)}"
            if self._order_by:
                query += f" ORDER BY {self._order_by}"
            if self._limit:
                query += f" LIMIT {self._limit}"

            cursor.execute(query, where_vals)
            rows = cursor.fetchall()
            deserialized = [self._deserialize_row(dict(r)) for r in rows]
            
            # Populate joins
            for join in joins:
                rel_table = join["relation"]
                fields = join["fields"]
                fk_col = join["fk"]
                
                for row in deserialized:
                    fk_val = row.get(fk_col)
                    if fk_val:
                        try:
                            rel_cursor = conn.cursor()
                            # Verify table exists
                            rel_cursor.execute(f"SELECT name FROM sqlite_master WHERE type='table' AND name='{rel_table}'")
                            if rel_cursor.fetchone():
                                # Check fields in relation table
                                rel_cursor.execute(f"PRAGMA table_info({rel_table})")
                                rel_real_cols = {r[1] for r in rel_cursor.fetchall()}
                                rel_select_parts = []
                                for f in fields:
                                    if f in rel_real_cols:
                                        rel_select_parts.append(f)
                                    else:
                                        rel_select_parts.append(f"NULL AS {f}")
                                
                                rel_select = ",".join(rel_select_parts)
                                rel_cursor.execute(f"SELECT {rel_select} FROM {rel_table} WHERE id = ?", (fk_val,))
                                rel_row = rel_cursor.fetchone()
                                if rel_row:
                                    row[rel_table] = dict(rel_row)
                                else:
                                    row[rel_table] = None
                            else:
                                row[rel_table] = None
                        except Exception:
                            row[rel_table] = None
                    else:
                         row[rel_table] = None

            if self._single_flag:
                return SQLiteExecuteResult(deserialized[0] if deserialized else None)
            return SQLiteExecuteResult(deserialized)

        except Exception as e:
            return SQLiteExecuteResult([], error=e)
        finally:
            conn.close()

    def _build_where(self, real_cols):
        clauses = []
        vals = []
        for k, v in self._eq_conditions.items():
            if k in real_cols:
                clauses.append(f"{k} = ?")
                vals.append(v)
        for k, v in self._is_conditions.items():
            if k in real_cols:
                if v is None:
                    clauses.append(f"{k} IS NULL")
                else:
                    clauses.append(f"{k} = ?")
                    vals.append(v)
        for k, v in self._in_conditions.items():
            if k in real_cols:
                placeholders = ",".join(["?"] * len(v))
                clauses.append(f"{k} IN ({placeholders})")
                vals.extend(v)

        # Parse Postgrest OR filter if present
        if self._or_condition:
            or_parts = self._or_condition.strip("()").split(",")
            or_clauses = []
            for part in or_parts:
                part = part.strip()
                if not part:
                    continue
                col = None
                op = None
                val = None
                
                for possible_op in [".ilike.", ".like.", ".eq."]:
                    if possible_op in part:
                        col, val = part.split(possible_op, 1)
                        op = possible_op
                        break
                
                if col and op and col in real_cols:
                    val = val.strip('"\'')
                    if op in [".ilike.", ".like."]:
                        val = val.replace("%", "")
                        or_clauses.append(f"{col} LIKE ?")
                        vals.append(f"%{val}%")
                    elif op == ".eq.":
                        or_clauses.append(f"{col} = ?")
                        vals.append(val)
            if or_clauses:
                clauses.append(f"({' OR '.join(or_clauses)})")
                
        return clauses, vals

    def _deserialize_row(self, row: Dict[str, Any]) -> Dict[str, Any]:
        # Helper to parse text columns back to dictionary/list if valid JSON
        for k, v in row.items():
            if isinstance(v, str) and (v.startswith("{") or v.startswith("[")):
                try:
                    row[k] = json.loads(v)
                except Exception:
                    pass
        return row

class SQLiteSupabaseAuth:
    def get_user(self):
        class MockUser:
            id = "00000000-0000-0000-0000-000000000000"
            email = "demo-analyst@evidenceos.internal"
            role = "authenticated"
        class MockUserResponse:
            user = MockUser()
        return MockUserResponse()

class SQLiteStorageBucket:
    def __init__(self, bucket_name: str, db_path: str):
        self.bucket_name = bucket_name
        self.db_path = db_path

    def download(self, storage_path: str) -> bytes:
        # Resolve path locally:
        # e.g., case_zero/server_room_cctv.mp4 -> python-engine/app/datasets/case_zero/server_room_cctv.mp4
        base_dir = os.path.dirname(os.path.dirname(__file__)) # python-engine/app
        local_file = os.path.abspath(os.path.join(base_dir, "datasets", storage_path))
        if not os.path.exists(local_file):
            # Try workspace root
            local_file = os.path.abspath(os.path.join(os.path.dirname(self.db_path), "..", "python-engine", "app", "datasets", storage_path))
        
        if os.path.exists(local_file):
            with open(local_file, "rb") as f:
                return f.read()
        
        raise FileNotFoundError(f"Local demo storage file not found at: {local_file}")

class SQLiteStorage:
    def __init__(self, db_path: str):
        self.db_path = db_path

    def from_(self, bucket_name: str) -> SQLiteStorageBucket:
        return SQLiteStorageBucket(bucket_name, self.db_path)

class SQLiteSupabaseClient:
    """Mock Supabase client that queries local SQLite instead of remote Supabase."""
    
    def __init__(self, db_path: str = None):
        if db_path is None:
            if os.path.isabs(settings.SQLITE_DB_PATH):
                db_path = settings.SQLITE_DB_PATH
            else:
                db_path = os.path.join(os.path.dirname(__file__), "..", "..", settings.SQLITE_DB_PATH)
        self.db_path = os.path.abspath(db_path)
        
        # Ensure directories and schema exist
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        self._init_db()
        self.auth = SQLiteSupabaseAuth()
        self.storage = SQLiteStorage(self.db_path)

    def _init_db(self):
        # Delegate initialization to SQLiteInvestigationRepository's schema builder
        from app.repositories.sqlite_investigation_repository import SQLiteInvestigationRepository
        SQLiteInvestigationRepository(self.db_path)

    def table(self, table_name: str) -> SQLitePostgrestBuilder:
        return SQLitePostgrestBuilder(table_name, self.db_path)
