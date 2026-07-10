# EVIDENCE OS — DEMO SMOKE TEST VERIFICATION GUIDE

This document describes the instructions to spin up and verify the **EVIDENCE OS** platform in a recruiter-facing local environment.

## Prerequisites

- **Python 3.12** or higher
- **Node.js 18** or higher

---

## Step 1: Verify the Frontend Build

To ensure the TypeScript compiler passes and the production bundle is compilable, execute:

```bash
# Typecheck
npx tsc --noEmit

# ESLint Check
npx eslint src/lib/python-engine-client.ts src/routes/timeline.tsx src/routes/graph.tsx src/routes/communication.tsx src/routes/dashboard.tsx src/routes/evidence.tsx src/routes/silenteye.tsx

# Production Build
npm run build
```

---

## Step 2: Set Up Python Virtual Environment

Initialize a clean, isolated environment and install the required modules from the manifest:

```bash
# Create virtual environment
py -3.12 -m venv .venv-verify

# Install packages
.venv-verify\Scripts\pip.exe install -r python-engine\requirements.txt
```

---

## Step 3: Run the Test Suite

Ensure that the authentication, authorization, and visual analysis unit tests pass natively:

```bash
# Run pytest in verbose mode
.venv-verify\Scripts\python.exe -m pytest python-engine\tests -vv
```

---

## Step 4: Run the API Server & Health Check

Verify the FastAPI integration server launches and handles endpoint routing successfully:

```bash
# Set mock variables and start Uvicorn
$env:SUPABASE_URL="http://127.0.0.1:8001"
$env:SUPABASE_ANON_KEY="mock-anon-key"
.venv-verify\Scripts\python.exe -m uvicorn python-engine.app.main:app --host 127.0.0.1 --port 8000
```

From another terminal, test the following endpoints:

1. **Health Check** (Expected: `200 OK`)

   ```bash
   curl http://127.0.0.1:8000/health
   ```

2. **Unauthenticated Check** (Expected: `401 Unauthorized`)
   ```bash
   curl -X POST http://127.0.0.1:8000/api/v1/timeline/analyze/d3b07384-d113-4ec6-a5d7-ecf84177d611
   ```

---

## Step 5: Seeding & Running Case Zero

To seed the Case Zero synthetic dataset manually from the command line using your Supabase credentials:

```bash
.venv-verify\Scripts\python.exe python-engine\scripts\seed_case_zero.py --email "your-email@example.com" --password "your-password"
```

To run the unified orchestrator query via curl (substitute your user JWT token):

```bash
curl -X POST http://127.0.0.1:8000/api/v1/investigation/run/your-case-uuid \
  -H "Authorization: Bearer your-jwt-token"
```
