<div align="center">

# 📡 EVIDENCE OS

### Commercial-Grade Enterprise Digital Forensics & Intelligence Investigation Platform

<img src="https://img.shields.io/badge/Platform-Enterprise%20SaaS-blue?style=for-the-badge">
<img src="https://img.shields.io/badge/Forensics-Digital%20Evidence-success?style=for-the-badge">
<img src="https://img.shields.io/badge/Tech%20Stack-React%20%7C%20Vite%20%7C%20Tailwind-green?style=for-the-badge">
<img src="https://img.shields.io/badge/AI--Ready-Modular%20Architecture-black?style=for-the-badge">

---

### 🔍 Secure, Scalable Intelligence Workspaces

Evidence OS is an advanced, production-quality investigation workspace designed for digital forensics teams, corporate security, investigative journalists, compliance departments, and law enforcement agencies. Built to feel as powerful as Palantir, Linear, or modern enterprise intelligence suites.

</div>

---

# 📋 Table of Contents

- [Overview](#-overview)
- [Vision](#-vision)
- [Platform Modules](#-platform-modules)
  - [Investigation Dashboard](#1-investigation-dashboard)
  - [Case Management Workspaces](#2-case-management-workspaces)
  - [File & Media Management](#3-file--media-management)
  - [Interactive Timeline](#4-interactive-timeline)
  - [Interactive Knowledge Graph](#5-interactive-knowledge-graph)
  - [Global & Advanced Search](#6-global--advanced-search)
  - [Reporting & Audit Logging](#7-reporting--audit-logging)
- [System Architecture](#-system-architecture)
- [AI Services & Processing Pipeline](#-ai-services--processing-pipeline)
- [Database Schema Design](#-database-schema-design)
- [Tech Stack](#-tech-stack)
- [Getting Started & Installation](#-getting-started--installation)
- [Project Structure](#-project-structure)
- [Code Quality & Clean Architecture](#-code-quality--clean-architecture)
- [License](#-license)

---

# 🔍 Overview

**Evidence OS** is a decentralized, secure digital investigation system that streamlines evidence gathering, processing, analysis, and visualization. 

Instead of simple static lists, the platform offers an immersive, interactive experience:
*   **Media & Document Viewers** for rich evidence inspection (images, videos, PDF, transcripts, metadata).
*   **Dynamic Visualizations** including interactive timelines and link-analysis knowledge graphs.
*   **Extensible AI Pipelines** ready to handle OCR, facial recognition, LPR, audio transcription, and contradiction detection.
*   **Enterprise SaaS Collaboration** with team roles, real-time activity feeds, task management, and secure audit logs.

---

# 🎯 Vision

> Build a highly resilient, enterprise-grade intelligence tool that bridges complex forensic data with modular AI capabilities and intuitive, dark-mode visualization.

Designed from the ground up for high density information environments, ensuring a premium user experience, professional typography, and responsive grid layouts.

---

# 🧩 Platform Modules

### 1. Investigation Dashboard
A central command center monitoring active intelligence:
*   **Recent Investigations & Cases**: Quick list of pinned and active workspaces.
*   **AI Processing Queue**: Live status of files moving through parsing and recognition pipelines.
*   **Activity Logs & Notifications**: Audit feed of team changes, comments, and mentions.
*   **Performance Metrics & Heatmaps**: Spatial distribution and timeline density charts.

### 2. Case Management Workspaces
Isolated workspace environments for every case containing:
*   **Case Details**: Priorities, Statuses (Active, Closed, Archived), Location, Owner, and Tags.
*   **Team Access Controls**: Multi-role support (Administrator, Investigator, Analyst, Viewer, Guest) with granular permissions.
*   **Workspace Navigation**: Tabbed views for Evidence, Timeline, Graph, Notes, Tasks, and Settings.

### 3. File & Media Management
Enterprise file explorer equipped with:
*   **Universal Uploads**: Support for Images, Videos, Audio, PDFs, Spreadsheets (CSV, Excel), Archives (ZIP), Emails, and Logs.
*   **Rich Previews**: Native rendering of media and PDFs with metadata panels.
*   **Cryptographic Hash Generation**: Auto-placeholder for SHA-256 evidence integrity validation.

### 4. Interactive Timeline
A dynamic, horizontal scrollable engine allowing:
*   **Zooming & Grouping**: Zoom in on specific event dates or collapse sub-events.
*   **Event Cards**: Cards containing geo-coordinates, media links, and person references.
*   **Pinning & Comparison**: Side-by-side reconstruction of multi-witness events.

### 5. Interactive Knowledge Graph
A robust network mapping tool built for entity correlation:
*   **Nodes**: People, Organizations, Vehicles, Phones, Emails, Locations, and Evidence files.
*   **Edges**: Defined relationships (e.g., "Owned By", "Called", "Located At") with detailed contextual panels.
*   **Controls**: Pan, zoom, search nodes, filter by node-type, and expand connections dynamically.

### 6. Global & Advanced Search
A powerful search suite indexing the entire workspace:
*   **Filters**: Match tags, date ranges, priorities, locations, and file types.
*   **Saved Searches**: Save complex queries for ongoing investigations.

### 7. Reporting & Audit Logging
*   **Templates**: PDF-exportable Executive Summaries, Timeline reports, and Relationship analysis.
*   **Security Auditing**: Immutable user activity log capturing actions for compliance and court admissibility.

---

# 🏗 System Architecture

```mermaid
flowchart TD
    subgraph UI ["Client Layer (React 19 / Tailwind CSS v4)"]
        A[Dashboard] --> B[Case Workspaces]
        B --> C[Timeline View]
        B --> D[Knowledge Graph]
        B --> E[Media & Document Viewer]
        B --> F[Geospatial Mapping]
    end

    subgraph ServiceLayer ["Modular Service Contracts (src/services/index.ts)"]
        SL[Service Orchestrator / API Clients]
        SL --> OCR[OCR Service]
        SL --> VS[Vision & Object Detection]
        SL --> LPR[License Plate Recognition]
        SL --> TR[Audio Transcription]
        SL --> DP[Document Parser]
        SL --> TE[Timeline Reconstruction]
        SL --> GE[Graph Engine]
        SL --> RE[Report Generator]
    end

    subgraph Storage ["Backend & Relational Database (Supabase)"]
        DB[(PostgreSQL / Supabase)]
        DB --- Cases[Cases & Evidence]
        DB --- Users[Users & Organizations]
        DB --- Logs[Audit & Activity Logs]
        DB --- GraphData[Graph Nodes & Edges]
    end

    UI --> SL
    SL --> DB
```

---

# 🤖 AI Services & Processing Pipeline

The project features a modular processing queue. Files move through states:
`Uploaded` ➔ `Queued` ➔ `Processing` ➔ `Completed` / `Failed`.

A dedicated interface layer in [src/services/index.ts](file:///c:/Users/adity/OneDrive/Documents/GitHub/Evidence-OS/src/services/index.ts) provides typed contracts for:

| Service | Objective | Key Return Types |
|---|---|---|
| `ocrService` | Extract text & entities from documents/images | `{ text: string, entities: Entity[], confidence: number }` |
| `visionService` | Detect objects & draw bounding boxes | `Detection[] (label, confidence, bounding boxes)` |
| `speechService` | Transcribe voice & audio notes | `{ text: string, segments: Segment[] }` |
| `lprService` | License plate character recognition | `[{ plate: string, confidence: number }]` |
| `contradictionService` | Cross-analyze timelines for inconsistencies | `{ contradictions: number }` |
| `riskAnalysisService` | Generate risk scoring based on connections | `{ score: number, drivers: string[] }` |

---

# 🗄 Database Schema Design

Designed as a clean relational model optimized for complex intelligence graphs:

```
┌──────────────────┐      ┌──────────────────┐      ┌──────────────────┐
│   Organizations  │1    *│      Users       │1    *│    Audit Logs    │
│  (ID, Name, Meta)├─────►│ (ID, Email, Role)├─────►│(ID, User, Action)│
└────────┬─────────┘      └────────┬─────────┘      └──────────────────┘
         │1                        │1
         │                         │
         │*                        │* (Created By)
┌────────▼─────────────────────────▼─────────┐
│                   Cases                    │
│   (ID, Title, Status, Priority, OrgID)     │
└────────┬─────────────────────────┬─────────┘
         │1                        │1
         │*                        │*
┌────────▼─────────┐      ┌────────▼─────────┐
│     Evidence     │1    *│  Timeline Events │
│(ID, FilePath,Hash)├─────►│ (ID, Date, Meta) │
└────────┬─────────┘      └──────────────────┘
         │1
         │* (Extracts Nodes)
┌────────▼─────────────────────────┐
│           Graph Nodes            │
│ (ID, Type [Person/Vehicle], Meta)│
└────────┬─────────────────────────┘
         │*
         │*
┌────────▼─────────────────────────┐
│        Graph Relationships       │
│ (SourceNodeID, TargetNodeID,Type)│
└──────────────────────────────────┘
```

---

# 🛠 Tech Stack

*   **Core**: [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/)
*   **Build Tool**: [Vite](https://vitejs.dev/)
*   **Routing**: [TanStack Router & Start](https://tanstack.com/router)
*   **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
*   **UI Components**: [Radix UI primitives](https://www.radix-ui.com/), Lucide Icons, Recharts (data visualizations), Embla Carousel
*   **Backend & DB**: [Supabase JS Client](https://supabase.com/) & PostgreSQL

---

# 🚀 Getting Started & Installation

### Prerequisites
*   [Node.js](https://nodejs.org/) (v18 or higher recommended)
*   [Bun](https://bun.sh/) or `npm`

### Installation Steps

1.  Clone the repository and navigate to the directory:
    ```bash
    git clone https://github.com/Adi3182004/evidence-os.git
    cd evidence-os
    ```

2.  Install dependencies:
    ```bash
    bun install
    # or
    npm install
    ```

3.  Configure Environment Variables:
    Create or check the `.env` file in the root directory:
    ```env
    VITE_SUPABASE_PROJECT_ID="your_supabase_project_id"
    VITE_SUPABASE_PUBLISHABLE_KEY="your_supabase_anon_key"
    VITE_SUPABASE_URL="your_supabase_project_url"
    ```

4.  Run the development server:
    ```bash
    bun run dev
    # or
    npm run dev
    ```

5.  Open your browser and navigate to `http://localhost:3000` (or the port specified in console).

---

# 📁 Project Structure

```text
├── .evidence-os/           # Platform settings & config
├── docs/                   # Additional platform documentation
├── src/
│   ├── components/         # Global reusable UI (charts, dialogs, tables)
│   ├── features/           # Feature-specific components
│   │   ├── cases/          # Case workspace pages & detail modules
│   │   ├── evidence/       # Upload logs, grid view, metadata panels
│   │   ├── graph/          # Knowledge graph link-analysis visualization
│   │   ├── media/          # Custom PDF/Video/Audio viewing frames
│   │   └── timeline/       # Zoomable timeline list & comparisons
│   ├── hooks/              # Global React hooks
│   ├── integrations/       # Backend integrations (Supabase connections)
│   ├── lib/                # Shared utilities, TS types & helper functions
│   ├── routes/             # TanStack Start File-based Routing
│   │   ├── auth/           # Login, Register, Forget, Verify routes
│   │   ├── cases.index.tsx # Primary Case dashboard
│   │   ├── graph.tsx       # Standalone link analysis page
│   │   ├── timeline.tsx    # Interactive timeline view
│   │   └── settings.tsx    # Organization & User settings page
│   ├── services/           # Service interfaces (API & AI Mock contracts)
│   └── styles.css          # Tailwind CSS global stylesheet
├── package.json
└── vite.config.ts
```

---

# 🛡 Code Quality & Clean Architecture

Evidence OS maintains strict decoupling between the user interface and business/AI logic. 

**Guideline for extending to Production Systems:**
*   **Stable Contracts**: Callers must *only* interact with functions exposed in `src/services/index.ts`.
*   **Database Schema Integrity**: When adding columns, ensure updates are fully mapped in `@/lib/types` and Supabase models.
*   **Routing Convention**: All files in `src/routes/` utilize TanStack file-based routing. Do not place routing definitions in `src/components/`.

---

# 📄 License

Evidence OS is licensed under the [MIT License](LICENSE).
