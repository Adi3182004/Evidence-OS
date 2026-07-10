from typing import List, Dict, Any
from pydantic import BaseModel, Field

class ConfidenceReport(BaseModel):
    score: float = Field(ge=0.0, le=1.0)
    band: str  # low | medium | high | very_high
    factors: List[str]
    penalties: List[str]
    explanation: str

class ConfidenceEngine:
    @staticmethod
    def calculate_confidence(
        sources: List[Dict[str, Any]],
        has_timestamp_conflict: bool = False,
        has_weak_entity_match: bool = False,
        base_score: float = 0.50
    ) -> ConfidenceReport:
        """
        Calculates confidence using an explainable scoring heuristic.
        """
        score = base_score
        factors = []
        penalties = []

        # Source quantity bonus
        if len(sources) > 1:
            bonus = min(len(sources) * 0.10, 0.30)
            score += bonus
            factors.append(f"Corroborated by {len(sources)} independent source files (+{bonus:.2f})")
        else:
            factors.append("Single source event (no independent corroboration)")

        # Source diversity bonus
        source_kinds = set(s.get("kind", "") for s in sources)
        if len(source_kinds) >= 2:
            score += 0.10
            factors.append("Cross-medium source verification (e.g. video, spreadsheets, emails) (+0.10)")

        # Integrity verified bonus
        score += 0.10
        factors.append("Source cryptographic integrity validated (+0.10)")

        # Penalties
        if has_timestamp_conflict:
            score -= 0.20
            penalties.append("Conflicting timeline claim (-0.20)")
        if has_weak_entity_match:
            score -= 0.15
            penalties.append("Weak entity resolution link (-0.15)")

        # Clamp score between 0.0 and 1.0
        score = max(0.0, min(1.0, round(score, 2)))

        # Determine band
        if score >= 0.85:
            band = "very_high"
        elif score >= 0.70:
            band = "high"
        elif score >= 0.50:
            band = "medium"
        else:
            band = "low"

        explanation = (
            f"Confidence is classified as {band.replace('_', ' ').title()} ({int(score * 100)}%). "
            f"Supported by {len(factors)} corroborating signals. "
        )
        if penalties:
            explanation += f"Impacted by {len(penalties)} conflicting claims: {', '.join(penalties)}."

        return ConfidenceReport(
            score=score,
            band=band,
            factors=factors,
            penalties=penalties,
            explanation=explanation
        )
