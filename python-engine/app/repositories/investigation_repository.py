from abc import ABC, abstractmethod
from typing import List, Dict, Any

class InvestigationRepository(ABC):
    """Abstract Base Class for Case Zero investigation storage operations."""

    @abstractmethod
    def get_case(self, case_id: str) -> Dict[str, Any]:
        """Fetch basic case details."""
        pass

    @abstractmethod
    def case_exists(self, code: str) -> bool:
        """Check if case exists by unique code."""
        pass

    @abstractmethod
    def load_evidence(self, case_id: str) -> List[Dict[str, Any]]:
        """Load all evidence rows for a given case."""
        pass

    @abstractmethod
    def load_timeline_events(self, case_id: str) -> List[Dict[str, Any]]:
        """Load all timeline events for a given case."""
        pass

    @abstractmethod
    def load_communication_events(self, case_id: str) -> List[Dict[str, Any]]:
        """Load all message communication events for a given case."""
        pass

    @abstractmethod
    def delete_analysis_findings(self, case_id: str) -> None:
        """Delete all computed analysis findings for a case."""
        pass

    @abstractmethod
    def create_analysis_finding(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        """Insert a newly computed analysis finding."""
        pass
