# EVIDENCE OS — KNOWLEDGE DNA PROVENANCE MODEL

This document defines the **Knowledge DNA** lineage tracking model in EVIDENCE OS.

---

## 1. Lineage Concept

Every forensic finding must support lineage tracing back to original, unredacted file hashes to prove investigator credibility.

## 2. Lineage Chain Schema

The provenance chain is structured as:

```json
{
  "finding_id": "uuid",
  "derived_element": "Finding Title",
  "sources": [
    {
      "id": "evidence-uuid",
      "name": "access_log.csv",
      "kind": "spreadsheet",
      "hash": "sha256-hash-here",
      "fragment": "Actor: Maya Rao, Action: entry"
    }
  ],
  "steps": [
    {
      "step_type": "extraction",
      "description": "Evidence parsing & integrity verification.",
      "confidence": 1.0,
      "timestamp": "iso-time"
    },
    {
      "step_type": "fusion",
      "description": "Chronological grouping of logs and transcripts.",
      "confidence": 0.85,
      "timestamp": "iso-time"
    }
  ]
}
```

This is rendered interactively inside the **Investigation Workspace** tab, allowing recruiters to see the exact sequence of data transformations.
