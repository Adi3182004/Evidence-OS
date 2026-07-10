"""
Tests for ChronoTwin Timeline Intelligence Service.
Run with: pytest tests/ -v
"""
import pytest
from datetime import datetime, timezone, timedelta
from app.services.timeline.chronotwin import (
    extract_timestamps_from_text,
    detect_timeline_gaps,
    detect_contradictions,
    detect_suspicious_sequences,
    analyze_timeline,
)


# ─── Timestamp extraction ────────────────────────────────────

def test_extract_iso_timestamps():
    text = "The incident occurred at 2024-03-14T09:30:00Z and again at 2024-03-15T14:00:00Z"
    results = extract_timestamps_from_text(text, "test-001")
    assert len(results) == 2
    assert results[0].confidence >= 0.9
    assert results[0].source_id == "test-001"


def test_extract_us_date():
    text = "Shipment logged on 03/15/2024 by warehouse staff."
    results = extract_timestamps_from_text(text, "test-002")
    assert len(results) >= 1


def test_extract_no_dates():
    text = "No dates here, just a regular statement."
    results = extract_timestamps_from_text(text, "test-003")
    assert len(results) == 0


# ─── Gap detection ───────────────────────────────────────────

def _make_events(timestamps: list[str]) -> list[dict]:
    return [{"id": f"evt-{i}", "ts": ts, "title": f"Event {i}", "kind": "system"} for i, ts in enumerate(timestamps)]


def test_gap_detected_above_threshold():
    events = _make_events([
        "2024-01-01T10:00:00Z",
        "2024-01-20T10:00:00Z",  # 19 day gap
    ])
    gaps = detect_timeline_gaps(events, min_gap_hours=12.0)
    assert len(gaps) == 1
    assert gaps[0].duration_seconds > 60 * 60 * 12
    assert gaps[0].severity == "critical"


def test_no_gap_below_threshold():
    events = _make_events([
        "2024-01-01T10:00:00Z",
        "2024-01-01T18:00:00Z",  # 8 hour gap
    ])
    gaps = detect_timeline_gaps(events, min_gap_hours=12.0)
    assert len(gaps) == 0


def test_no_gap_single_event():
    events = _make_events(["2024-01-01T10:00:00Z"])
    gaps = detect_timeline_gaps(events)
    assert len(gaps) == 0


# ─── Contradiction detection ─────────────────────────────────

def test_contradiction_same_actor_different_locations():
    events = [
        {"id": "e1", "ts": "2024-03-14T10:00:00Z", "actor": "John Smith", "location": "Warehouse A", "title": "Entry"},
        {"id": "e2", "ts": "2024-03-14T10:15:00Z", "actor": "John Smith", "location": "Airport B", "title": "Seen"},
    ]
    contradictions = detect_contradictions(events)
    assert len(contradictions) == 1
    assert contradictions[0].contradiction_type == "location_conflict"
    assert contradictions[0].confidence >= 0.7


def test_no_contradiction_same_location():
    events = [
        {"id": "e1", "ts": "2024-03-14T10:00:00Z", "actor": "John Smith", "location": "Warehouse A", "title": "Entry"},
        {"id": "e2", "ts": "2024-03-14T10:15:00Z", "actor": "John Smith", "location": "Warehouse A", "title": "Exit"},
    ]
    contradictions = detect_contradictions(events)
    assert len(contradictions) == 0


# ─── Full analysis ───────────────────────────────────────────

def test_full_analysis_returns_result():
    events = _make_events([
        "2024-01-01T10:00:00Z",
        "2024-01-20T10:00:00Z",
        "2024-01-21T10:00:00Z",
    ])
    result = analyze_timeline(events, min_gap_hours=12.0)
    assert result.event_count == 3
    assert len(result.gaps) >= 1
    assert isinstance(result.contradictions, list)
    assert isinstance(result.suspicious_sequences, list)


# ─── Entity resolution ───────────────────────────────────────

def test_entity_resolution_abbreviation():
    from app.services.entity_resolution.resolver import compare_entities
    a = {"id": "p1", "kind": "person", "name": "A. Sharma"}
    b = {"id": "p2", "kind": "person", "name": "Aditya Sharma"}
    candidate = compare_entities(a, b, threshold=0.55)
    assert candidate is not None
    assert candidate.match_score >= 0.55


def test_entity_resolution_exact():
    from app.services.entity_resolution.resolver import compare_entities
    a = {"id": "p1", "kind": "person", "name": "John Smith"}
    b = {"id": "p2", "kind": "person", "name": "John Smith"}
    candidate = compare_entities(a, b, threshold=0.60)
    assert candidate is not None
    assert candidate.match_score >= 0.90


def test_entity_resolution_no_match():
    from app.services.entity_resolution.resolver import compare_entities
    a = {"id": "p1", "kind": "person", "name": "Alice Johnson"}
    b = {"id": "p2", "kind": "person", "name": "Bob Williams"}
    candidate = compare_entities(a, b, threshold=0.60)
    assert candidate is None


def test_timezone_normalization():
    from app.services.timeline.chronotwin import _parse_to_utc
    # A. UTC-aware
    dt_a = _parse_to_utc("2026-07-08T19:45:00Z")
    assert dt_a.tzinfo is not None
    assert dt_a.hour == 19
    assert dt_a.minute == 45
    
    # B. Explicit positive offset (+05:30)
    dt_b = _parse_to_utc("2026-07-09T01:15:00+05:30")
    assert dt_b.tzinfo is not None
    assert dt_b.hour == 19
    assert dt_b.minute == 45
    assert dt_b == dt_a # Same instant
    
    # C. Explicit negative offset (-08:00)
    dt_d = _parse_to_utc("2026-07-08T11:45:00-08:00")
    assert dt_d.tzinfo is not None
    assert dt_d.hour == 19
    assert dt_d.minute == 45
    assert dt_d == dt_a # Same instant

    # D. Naive timestamp (must be normalized as UTC, not system local)
    dt_c = _parse_to_utc("2026-07-08 20:41:00")
    assert dt_c.tzinfo is not None
    assert dt_c.hour == 20
    assert dt_c.minute == 41
    
    # E. False temporal contradiction check (same instant different offset)
    assert dt_a == dt_b
    assert dt_a == dt_d
    assert not (dt_a != dt_b)

