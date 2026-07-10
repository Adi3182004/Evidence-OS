# EVIDENCE OS — Recruiter Local Demo Mode Documentation

This document explains how to launch and execute the unified **Local Demo Mode** of **EVIDENCE OS** offline.

---

## 1. Overview

The local demo persistence layer runs Case Zero (**Operation Vanishing Ledger**) completely offline using **SQLite** as the database store and **OpenCV MOG2 background subtraction** for local video motion analytics.

This enables you to run the entire recruiting and interview pipeline on a developer laptop without requiring access to external Supabase keys or downloading massive YOLO model weights.

---

## 2. Prerequisites

- **Python 3.12+**
- **Node.js 18+**
- OpenCV (`opencv-python`) and pytest libraries installed in the python virtual environment.

---

## 3. Quick Start (One Command Launch)

Open a PowerShell terminal in the repository root directory and execute:

```powershell
./demo.ps1
```

The script will automatically:

1. Verify your python virtual environment.
2. Initialize the local database file `python-engine/data/evidenceos_demo.db` (ignored by Git).
3. Idempotently seed all timeline, communication logs, entities, and evidence metadata records.
4. Launch the FastAPI backend on `http://127.0.0.1:8000` in **LOCAL DEMO MODE**.
5. Launch the Vite React frontend on `http://localhost:5173`.

Press `Ctrl+C` in the terminal to cleanly terminate all processes.

---

## 4. Manual Configuration (Optional)

If you prefer starting services manually, configure the environments as follows:

### Backend Configuration

Set the persistence mode environment variable before starting uvicorn:

```powershell
$env:EVIDENCEOS_MODE="local_demo"
cd python-engine
..\.venv-verify\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### Seeding Case Zero Locally

```powershell
.venv-verify\Scripts\python.exe python-engine/scripts/seed_case_zero.py --mode local
```

---

## 5. Recruiter Walking Path (Step-by-Step)

Once both servers are running:

1. Open your browser and navigate to `http://localhost:5173/auth/login`.
2. Click the highlighted button **Launch Recruiter Local Demo** (this routes you directly to Case Zero without requiring manual sign-up).
3. Click **Next** on the floating **Demo Story Mode Guide** card to follow the guided steps.
4. Click **Run Forensic Analysis** to execute the local orchestrator:
   - The UI will display a live stage-by-stage check of the pipeline processing.
   - Findings will be persisted locally to SQLite.
5. Inspect the generated timeline anomalies, gap windows, and communication spike charts.
6. Navigate to the **Interactive Assistant** and verify the grounded responses. Try asking:
   - _"Who was active during the critical window?"_
   - _"What evidence contradicts Maya Rao's statement?"_
   - _"Why is Orion Logistics relevant?"_
7. Click **Generate Report** in the top action panel:
   - A beautifully styled HTML investigation report will compile and automatically open in a new browser tab.
8. Click **Reset Findings** to clear the SQLite findings database, verify that source files are preserved, and rerun to verify determinism.
