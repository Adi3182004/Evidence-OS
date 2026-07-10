# EVIDENCE OS — Build Plan

An enterprise-grade investigation platform UI. Given the scope (30+ screens, 15+ AI services, full DB schema, real-time features), I'll build this in **two phases**. This plan covers **Phase 1**: a complete, navigable, visually premium frontend with mock data and a clean service layer ready for real backends. Phase 2 (Lovable Cloud auth, real uploads, real processing pipeline, live collaboration) comes after you approve Phase 1.

## Phase 1 Scope

### Design system (dark, enterprise, glassmorphism)

- Rewrite `src/styles.css` tokens: deep-navy background, cyan/violet accents, semantic tokens for surface tiers (surface-1/2/3), glass, borders, glow, status colors (info/warn/danger/success/critical).
- Typography: Inter for UI, JetBrains Mono for evidence hashes/metadata.
- Custom shadcn variants (button: primary/ghost/danger/glass; card: glass/elevated; badge: status).
- Global layout shell: collapsible sidebar, top bar (global search + notifications + user), breadcrumb, content area.

### Routing (TanStack Start file routes)

```
/                       → redirect to /dashboard
/auth/login, /auth/register, /auth/forgot, /auth/verify   (UI only, mock)
/dashboard
/cases                  (list + filters)
/cases/$caseId          (workspace layout w/ nested tabs)
  /overview /evidence /timeline /graph /media /notes /tasks
  /people /organizations /vehicles /locations /reports
  /settings /activity /audit
/evidence               (global evidence library)
/timeline               (global timeline)
/graph                  (global knowledge graph)
/search                 (advanced search builder + results)
/reports                (templates + generated)
/tasks
/notifications
/settings/*             (profile, org, team, security, api-keys, integrations, audit, storage, preferences)
```

### Mock data + service layer

`src/services/` with typed interfaces for every backend:

- `ocr`, `vision`, `speech`, `video-analysis`, `timeline-engine`, `graph-engine`, `evidence-engine`, `object-detection`, `face-detection`, `lpr`, `document-parser`, `transcription`, `risk-analysis`, `report-generator`, `recommendation`.
- Each exports typed `async` functions returning mock results with realistic delays + progress events.
- `src/data/mock/` contains seed investigations, files, people, vehicles, orgs, timeline events, graph nodes/edges, tasks, reports, notifications, activity.
- `src/lib/store.ts` — Zustand store for UI state (filters, selection, processing queue).

### Feature screens (all with real interactions, not stubs)

- **Dashboard**: stat cards, processing queue widget, recent cases, activity feed, storage donut, notifications preview, quick actions, timeline preview strip, pinned cases, system status.
- **Case list**: table + card view toggle, priority/status/tag filters, saved views.
- **Case workspace**: sticky header with case meta, tabbed sub-nav, all 14 sub-routes rendered with real mock content.
- **Evidence library**: grid/list, type filters, bulk select, preview drawer with metadata, hash, chain-of-custody, versions, annotations.
- **Media viewer**: dialog/route with image zoom, video player w/ frame markers, PDF viewer (via iframe), audio waveform placeholder, side panels for annotations + AI results.
- **Timeline**: horizontal zoomable timeline (custom SVG/canvas-lite), grouping, filter chips, event cards with hover preview, jump-to-date.
- **Knowledge graph**: force-directed via `react-force-graph-2d` (or lightweight custom). Node types color-coded, pan/zoom, click for detail drawer.
- **Search**: advanced builder (field/operator/value rows), saved & recent, faceted results.
- **Reports**: 8 template cards, generator wizard, preview pane, PDF export placeholder.
- **Tasks**: kanban + list, assignees, checklist, comments.
- **Notifications center**: grouped, read/unread, filters.
- **Settings**: all sub-pages with functional forms (persist to localStorage).

### Processing pipeline UI

`src/features/pipeline/` — queue view showing files transitioning through `uploaded → queued → processing → completed / failed / cancelled`. Progress simulated via service layer; UI is real.

### Auth (UI only in Phase 1)

Full login/register/forgot/verify screens with validation (zod + react-hook-form). Mock auth stored in localStorage. Role-based nav gating via a `useAuth` hook.

### Technical details

- No backend enabled yet. All data lives in `src/data/mock/` + localStorage for user-modified state.
- Every service has a `// TODO: replace with real backend` marker and a stable typed contract, so Phase 2 can swap implementations.
- Head metadata on every route.
- SEO: sitemap.xml + robots.txt.

### Deliverables (Phase 1 file count ~80-100)

Core layout, all routes above, mock data, service interfaces, shared components (DataTable, FilterBar, EmptyState, StatusBadge, PriorityBadge, UserAvatar, GlassCard, PageHeader, DetailDrawer, ConfirmDialog, ProcessingQueueItem, TimelineTrack, GraphCanvas, MediaViewer).

## Phase 2 (after approval)

Enable Lovable Cloud → real auth, DB schema for all 24 tables, real file storage, real upload → processing queue with edge/server functions, RLS policies, real-time notifications, actual AI service integrations (OCR via `tesseract.js` or Cloud AI Gateway, transcription via Gateway, etc.).

## Confirm to proceed

Reply "go" to build Phase 1, or tell me what to trim/add first (e.g. "skip graph and reports for now" or "enable Cloud immediately").
