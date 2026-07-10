from typing import List, Dict, Any
from app.repositories.investigation_repository import InvestigationRepository

class SupabaseInvestigationRepository(InvestigationRepository):
    """Supabase RLS-compliant database implementation of InvestigationRepository."""

    def __init__(self, db):
        self.db = db

    def get_case(self, case_id: str) -> Dict[str, Any]:
        resp = self.db.table("cases").select("*").eq("id", case_id).single().execute()
        return resp.data or {}

    def case_exists(self, code: str) -> bool:
        resp = self.db.table("cases").select("id").eq("code", code).execute()
        return len(resp.data) > 0 if resp.data else False

    def load_evidence(self, case_id: str) -> List[Dict[str, Any]]:
        resp = self.db.table("evidence").select("*").eq("case_id", case_id).execute()
        return resp.data or []

    def load_timeline_events(self, case_id: str) -> List[Dict[str, Any]]:
        resp = self.db.table("timeline_events").select("*").eq("case_id", case_id).execute()
        return resp.data or []

    def load_communication_events(self, case_id: str) -> List[Dict[str, Any]]:
        resp = self.db.table("communication_events").select("*").eq("case_id", case_id).execute()
        return resp.data or []

    def delete_analysis_findings(self, case_id: str) -> None:
        self.db.table("analysis_findings").delete().eq("case_id", case_id).execute()

    def create_analysis_finding(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        resp = self.db.table("analysis_findings").insert(payload).execute()
        return resp.data[0] if resp.data else {}
