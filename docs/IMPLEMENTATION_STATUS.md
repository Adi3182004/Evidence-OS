# EVIDENCE OS — Implementation Status

This document defines the current status of all intelligence services, frontend pages, database tables, and integrations in EVIDENCE OS.

## 1. Database Schema Status

All schema components are applied via migration `20260708000001_intelligence_tables.sql` and are statically verified.

| Table / Column                    | Purpose                                         | Status               | Notes                            |
| :-------------------------------- | :---------------------------------------------- | :------------------- | :------------------------------- |
| `communication_events`            | Stores messaging metadata (emails/chats)        | **VERIFIED WORKING** | Table exists with indexes & RLS. |
| `analysis_findings`               | Stores anomalies, timeline gaps, contradictions | **VERIFIED WORKING** | Table exists with indexes & RLS. |
| `entity_resolution_candidates`    | Stores pairwise fuzzy entity matches            | **VERIFIED WORKING** | Table exists with indexes & RLS. |
| `custody_events`                  | Stores SHA-256 integrity logs & custody history | **VERIFIED WORKING** | Table exists with indexes & RLS. |
| `assistant_conversations`         | AI Investigator conversation sessions           | **VERIFIED WORKING** | Table exists with indexes & RLS. |
| `assistant_messages`              | Individual messages per conversation session    | **VERIFIED WORKING** | Table exists with indexes & RLS. |
| `locations.lat` & `locations.lng` | Geographic coordinates for locations            | **VERIFIED WORKING** | Columns added.                   |
| `reports.summary`                 | Text preview summary of generated reports       | **VERIFIED WORKING** | Column added.                    |
| `processing_jobs.error_message`   | Detailed error string for processing jobs       | **VERIFIED WORKING** | Column added.                    |

---

## 2. Frontend Pages Status

All global and intelligence pages are registered and compile successfully.

| Route / Page                         | Data Source                                                     | Status               | Features Verified                                                                                      |
| :----------------------------------- | :-------------------------------------------------------------- | :------------------- | :----------------------------------------------------------------------------------------------------- |
| **Timeline** (`/timeline`)           | Real `timeline_events`                                          | **VERIFIED WORKING** | Case filter, kind filter, text search, sorted timeline visual track.                                   |
| **Knowledge Graph** (`/graph`)       | Real `people`, `orgs`, `vehicles`, `locations`, `relationships` | **VERIFIED WORKING** | Corpus-wide graph parsing. Graph-canvas nodes render. Drawer details load.                             |
| **Processing Queue** (`/queue`)      | Real `processing_jobs`                                          | **VERIFIED WORKING** | Retry (re-queues job), Cancel (sets cancelled), 5s auto-polling, status summary.                       |
| **Tasks** (`/tasks`)                 | Real `tasks`                                                    | **VERIFIED WORKING** | Kanban columns, create task, move column (drag/click), delete task, case filter.                       |
| **Storage** (`/storage`)             | Real `evidence` metadata                                        | **VERIFIED WORKING** | Real file kinds parsed, real bytes formatted, responsive sizing cards.                                 |
| **Audit Log** (`/audit`)             | Real `audit_log`                                                | **VERIFIED WORKING** | Live database logging, search, user association.                                                       |
| **Notifications** (`/notifications`) | Real `notifications`                                            | **VERIFIED WORKING** | List alerts, Mark single read, Mark all read.                                                          |
| **AI Investigator** (`/assistant`)   | Real DB Case Context (RAG)                                      | **VERIFIED WORKING** | Context compilation (OCR text, transcripts, timeline, people), cites source IDs, refuses to fabricate. |
| **SilentEye** (`/silenteye`)         | Real `detections`                                               | **VERIFIED WORKING** | Filters by face/object/plate, minimum confidence filter, top labels summary, mock video play.          |
| **Communication** (`/communication`) | Real `communication_events`                                     | **VERIFIED WORKING** | Spike detection, top communicators, relationship pair volume list, channel breakdown.                  |
| **Geospatial** (`/geospatial`)       | Real `locations` + `timeline_events`                            | **VERIFIED WORKING** | OpenStreetMap embed with coordinate-based map bounding box. Coordinates and named lists.               |
| **Reports Hub** (`/reports`)         | Real `reports` + TanStack ServerFn                              | **VERIFIED WORKING** | Template selection, case selection, server-side narrative generation (Gemini), storage uploading.      |

---

## 3. Python Intelligence Engine Services (`python-engine/`)

Runs as a FastAPI backend, verified via 12 deterministic unit tests.

| Service                     | Python Core Logic                             | API Endpoint                        | Integration Status                                                                          |
| :-------------------------- | :-------------------------------------------- | :---------------------------------- | :------------------------------------------------------------------------------------------ |
| **ChronoTwin**              | Gap & contradiction parsing                   | `/api/v1/timeline/analyze`          | **BACKEND IMPLEMENTED, NOT INTEGRATED** (Frontend reads findings directly from Supabase DB) |
| **Entity Resolution**       | RapidFuzz similarity + abbreviation matching  | `/api/v1/entity-resolution/resolve` | **BACKEND IMPLEMENTED, NOT INTEGRATED** (Frontend reads candidates from Supabase DB)        |
| **Communication Analytics** | NetworkX community detection + z-score spikes | `/api/v1/communication/analyze`     | **BACKEND IMPLEMENTED, NOT INTEGRATED** (Frontend reads events from Supabase DB)            |
| **SHA-256 Hashing**         | Streamed hashing for upload integrity         | `/api/v1/evidence/hash`             | **BACKEND IMPLEMENTED, NOT INTEGRATED**                                                     |
| **Integrity Verification**  | DB hash comparison vs storage download        | `/api/v1/evidence/verify`           | **BACKEND IMPLEMENTED, NOT INTEGRATED**                                                     |
| **AI Recommendations**      | Factual next-steps recommendation generation  | `/api/v1/recommendations/suggest`   | **BACKEND IMPLEMENTED, NOT INTEGRATED**                                                     |
| **Graph Centrality**        | NetworkX degree/betweenness centrality        | `/api/v1/graph/centrality`          | **BACKEND IMPLEMENTED, NOT INTEGRATED**                                                     |
