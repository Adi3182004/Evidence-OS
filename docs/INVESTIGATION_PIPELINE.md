# EVIDENCE OS — FORENSIC INVESTIGATION PIPELINE

This document describes the orchestration of the forensic analysis route `/api/v1/investigation/run/{case_id}` in EVIDENCE OS.

---

## 1. Pipeline Execution Flow

The orchestrator executes modules in the following order:

```
1. Load Source Evidence Documents & Logs
       │
       ▼
2. ChronoTwin Timeline Reconstruction (Normalizes timestamps, extracts events)
       │
       ▼
3. Heuristic Event Fusion (Groups events within a 2-minute delta)
       │
       ▼
4. Communication Intelligence (Modularity communities & activity spikes)
       │
       ▼
5. Discrepancy & Contradiction Detection (Flags statements vs badge activity)
       │
       ▼
6. Finding Confidence Scoring (Explainable score metrics & bands)
       │
       ▼
7. Persist Findings & DNA Lineage Maps (Saves to database)
```

## 2. Confidence Scoring Heuristics

Confidence is calculated dynamically inside `ConfidenceEngine`:

- **Base Score**: `0.50`
- **Corroboration Bonus**: `+0.10` per independent source file.
- **Source Diversity**: `+0.10` if mixing formats (spreadsheets, emails, video).
- **Integrity Verified**: `+0.10` bonus for verified hashes.
- **Timestamp Conflict**: `-0.20` penalty.
- **Weak Entity Match**: `-0.15` penalty.
