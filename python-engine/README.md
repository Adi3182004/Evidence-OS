# EVIDENCE OS — Python Intelligence Engine

A production-quality FastAPI microservice that powers the heavy-computation and AI logic for EVIDENCE OS.

## Architecture

```
python-engine/
├── app/
│   ├── main.py                        # FastAPI app entry point
│   ├── core/
│   │   ├── config.py                  # Pydantic Settings (reads .env)
│   │   └── supabase_client.py         # Service-role Supabase client
│   ├── api/
│   │   ├── health.py                  # GET /health
│   │   ├── timeline_api.py            # /api/v1/timeline/*
│   │   ├── entity_resolution_api.py   # /api/v1/entity-resolution/*
│   │   ├── communication_api.py       # /api/v1/communication/*
│   │   ├── recommendations_api.py     # /api/v1/recommendations/*
│   │   ├── evidence_api.py            # /api/v1/evidence/*
│   │   └── graph_api.py               # /api/v1/graph/*
│   ├── services/
│   │   ├── timeline/chronotwin.py     # ChronoTwin engine
│   │   └── entity_resolution/resolver.py  # Multi-signal fuzzy matcher
│   └── schemas/
│       ├── timeline.py
│       └── entity_resolution.py
└── tests/
    └── test_intelligence.py           # Pytest unit tests
```

## Quick Start

### 1. Install dependencies

```bash
cd python-engine
pip install -r requirements.txt
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your Supabase service role key and AI provider keys
```

### 3. Run the server

```bash
uvicorn app.main:app --reload --port 8000
```

The server starts at http://localhost:8000

### 4. Explore the API

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
- Health: http://localhost:8000/health

## Endpoints

### Timeline Intelligence (ChronoTwin)

| Method | Path                                        | Description                                                |
| ------ | ------------------------------------------- | ---------------------------------------------------------- |
| `POST` | `/api/v1/timeline/analyze/{case_id}`        | Full ChronoTwin analysis (gaps, contradictions, sequences) |
| `POST` | `/api/v1/timeline/extract-timestamps`       | Extract timestamps from freeform text                      |
| `GET`  | `/api/v1/timeline/gaps/{case_id}`           | Get persisted timeline gaps                                |
| `GET`  | `/api/v1/timeline/contradictions/{case_id}` | Get persisted contradictions                               |

### Entity Resolution

| Method | Path                                              | Description                  |
| ------ | ------------------------------------------------- | ---------------------------- |
| `POST` | `/api/v1/entity-resolution/resolve`               | Run pairwise entity matching |
| `GET`  | `/api/v1/entity-resolution/candidates/{case_id}`  | Get pending candidates       |
| `POST` | `/api/v1/entity-resolution/decide/{candidate_id}` | Accept or reject a candidate |

### Communication Intelligence

| Method | Path                                      | Description                      |
| ------ | ----------------------------------------- | -------------------------------- |
| `GET`  | `/api/v1/communication/analyze/{case_id}` | Full communication analysis      |
| `POST` | `/api/v1/communication/import/{case_id}`  | Bulk import communication events |

### Evidence Intelligence

| Method | Path                                       | Description                           |
| ------ | ------------------------------------------ | ------------------------------------- |
| `POST` | `/api/v1/evidence/hash`                    | Compute SHA-256 hash of uploaded file |
| `GET`  | `/api/v1/evidence/integrity/{evidence_id}` | Verify evidence integrity             |
| `GET`  | `/api/v1/evidence/duplicates/{case_id}`    | Find duplicate files                  |
| `GET`  | `/api/v1/evidence/custody/{evidence_id}`   | Chain-of-custody record               |

### AI Recommendations

| Method | Path                                | Description                |
| ------ | ----------------------------------- | -------------------------- |
| `GET`  | `/api/v1/recommendations/{case_id}` | Evidence-backed next steps |

### Graph Intelligence

| Method | Path                                           | Description                      |
| ------ | ---------------------------------------------- | -------------------------------- |
| `GET`  | `/api/v1/graph/centrality/{case_id}`           | Compute entity centrality scores |
| `GET`  | `/api/v1/graph/path/{case_id}?from_id=&to_id=` | Shortest path between entities   |

## Optional Features

Enable by setting feature flags in `.env`:

| Feature             | Flag                               | Requirement                               |
| ------------------- | ---------------------------------- | ----------------------------------------- |
| spaCy NLP           | `ENABLE_SPACY_NLP=true`            | `python -m spacy download en_core_web_sm` |
| YOLO Vision         | `ENABLE_YOLO_VISION=true`          | `pip install ultralytics` + model weights |
| Speaker Diarization | `ENABLE_PYANNOTE_DIARIZATION=true` | `pip install pyannote.audio` + HF token   |

## Running Tests

```bash
cd python-engine
pytest tests/ -v
```

## Connecting to the Frontend

Set the Python engine URL in the React app's `.env`:

```env
VITE_PYTHON_ENGINE_URL=http://localhost:8000
```

Then use it from frontend API calls. The engine is designed to be called from:

- Supabase Edge Functions (server-side, for scheduled analysis)
- Frontend direct calls (CORS is configured)
- Future: a job queue like Celery for background processing
