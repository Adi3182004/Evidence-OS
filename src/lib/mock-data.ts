import type {
  Case,
  EvidenceFile,
  TimelineEvent,
  GraphNode,
  GraphEdge,
  Person,
  Vehicle,
  Organization,
  Task,
  Report,
  Notification,
  ActivityEvent,
  User,
} from "./types";

export const currentUser: User = {
  id: "u_1",
  name: "M. Reyes",
  email: "m.reyes@evidenceos.io",
  role: "administrator",
  avatarColor: "oklch(0.72 0.16 210)",
  initials: "MR",
};

export const users: User[] = [
  currentUser,
  {
    id: "u_2",
    name: "A. Chen",
    email: "a.chen@evidenceos.io",
    role: "investigator",
    avatarColor: "oklch(0.7 0.18 295)",
    initials: "AC",
  },
  {
    id: "u_3",
    name: "J. Okafor",
    email: "j.okafor@evidenceos.io",
    role: "analyst",
    avatarColor: "oklch(0.75 0.17 155)",
    initials: "JO",
  },
  {
    id: "u_4",
    name: "S. Volkov",
    email: "s.volkov@evidenceos.io",
    role: "investigator",
    avatarColor: "oklch(0.78 0.16 75)",
    initials: "SV",
  },
  {
    id: "u_5",
    name: "L. Nakamura",
    email: "l.nakamura@evidenceos.io",
    role: "viewer",
    avatarColor: "oklch(0.65 0.22 15)",
    initials: "LN",
  },
];

const iso = (d: number) => new Date(Date.now() - d * 86400000).toISOString();

export const cases: Case[] = [
  {
    id: "c_001",
    code: "EOS-2024-0142",
    title: "Operation Nightingale",
    description:
      "Multi-jurisdictional fraud investigation involving shell entities across three countries.",
    priority: "critical",
    status: "active",
    owner: users[0],
    team: [users[0], users[1], users[3]],
    tags: ["fraud", "financial", "cross-border"],
    location: "Zurich, CH",
    startDate: iso(42),
    evidenceCount: 234,
    filesCount: 512,
    timelineEvents: 87,
    peopleCount: 14,
    vehiclesCount: 6,
    progress: 68,
    risk: 92,
    pinned: true,
    updatedAt: iso(0),
  },
  {
    id: "c_002",
    code: "EOS-2024-0138",
    title: "Harbor Warehouse Incident",
    description: "CCTV, drone footage, and witness statements from a bonded warehouse breach.",
    priority: "high",
    status: "active",
    owner: users[1],
    team: [users[1], users[2]],
    tags: ["surveillance", "physical-breach"],
    location: "Rotterdam, NL",
    startDate: iso(21),
    evidenceCount: 156,
    filesCount: 289,
    timelineEvents: 41,
    peopleCount: 8,
    vehiclesCount: 11,
    progress: 42,
    risk: 74,
    pinned: true,
    updatedAt: iso(1),
  },
  {
    id: "c_003",
    code: "EOS-2024-0133",
    title: "Insider Data Exfiltration",
    description: "Endpoint logs and email corpus review for suspected IP theft.",
    priority: "high",
    status: "active",
    owner: users[2],
    team: [users[2], users[0]],
    tags: ["cyber", "insider-threat", "email"],
    location: "Remote",
    startDate: iso(60),
    evidenceCount: 402,
    filesCount: 1204,
    timelineEvents: 156,
    peopleCount: 5,
    vehiclesCount: 0,
    progress: 81,
    risk: 66,
    updatedAt: iso(2),
  },
  {
    id: "c_004",
    code: "EOS-2024-0128",
    title: "Claim #48-A Vehicle Loss",
    description: "Insurance investigation into total-loss claim with disputed timeline.",
    priority: "medium",
    status: "pending",
    owner: users[3],
    team: [users[3]],
    tags: ["insurance", "vehicle"],
    location: "Lyon, FR",
    startDate: iso(15),
    evidenceCount: 62,
    filesCount: 88,
    timelineEvents: 22,
    peopleCount: 3,
    vehiclesCount: 2,
    progress: 34,
    risk: 41,
    updatedAt: iso(3),
  },
  {
    id: "c_005",
    code: "EOS-2024-0119",
    title: "Source Verification — Article 782",
    description: "Journalistic verification of leaked documents and metadata provenance.",
    priority: "medium",
    status: "open",
    owner: users[2],
    team: [users[2], users[4]],
    tags: ["journalism", "OSINT"],
    location: "Berlin, DE",
    startDate: iso(9),
    evidenceCount: 44,
    filesCount: 61,
    timelineEvents: 18,
    peopleCount: 7,
    vehiclesCount: 0,
    progress: 22,
    risk: 38,
    updatedAt: iso(4),
  },
  {
    id: "c_006",
    code: "EOS-2023-0997",
    title: "Perimeter Alarm Retrospective",
    description: "Retrospective compliance review of alarm system logs and access badges.",
    priority: "low",
    status: "closed",
    owner: users[1],
    team: [users[1]],
    tags: ["compliance"],
    location: "Milan, IT",
    startDate: iso(180),
    endDate: iso(30),
    evidenceCount: 22,
    filesCount: 34,
    timelineEvents: 12,
    peopleCount: 2,
    vehiclesCount: 0,
    progress: 100,
    risk: 12,
    updatedAt: iso(30),
  },
];

const stages: EvidenceFile["processing"][] = [
  "completed",
  "completed",
  "completed",
  "processing",
  "queued",
  "uploaded",
  "failed",
];
export const evidenceFiles: EvidenceFile[] = Array.from({ length: 42 }).map((_, i) => {
  const kinds: EvidenceFile["kind"][] = [
    "image",
    "video",
    "audio",
    "pdf",
    "document",
    "spreadsheet",
    "email",
    "archive",
    "log",
  ];
  const kind = kinds[i % kinds.length];
  const c = cases[i % cases.length];
  const stage = stages[i % stages.length];
  return {
    id: `f_${1000 + i}`,
    caseId: c.id,
    name: `${kind.toUpperCase()}_${c.code}_${String(i).padStart(3, "0")}.${kind === "image" ? "jpg" : kind === "video" ? "mp4" : kind === "audio" ? "wav" : kind === "pdf" ? "pdf" : kind === "spreadsheet" ? "xlsx" : kind === "email" ? "eml" : kind === "archive" ? "zip" : kind === "log" ? "log" : "docx"}`,
    kind,
    size: Math.floor(Math.random() * 90_000_000) + 40_000,
    hash: `sha256:${Array.from({ length: 12 })
      .map(() => Math.floor(Math.random() * 16).toString(16))
      .join("")}…`,
    uploadedBy: users[i % users.length].name,
    uploadedAt: iso((i % 30) + 1),
    status: (["new", "verified", "flagged", "verified"] as const)[i % 4],
    processing: stage,
    progress:
      stage === "processing"
        ? 30 + ((i * 7) % 60)
        : stage === "completed"
          ? 100
          : stage === "queued"
            ? 0
            : stage === "uploaded"
              ? 100
              : stage === "failed"
                ? 45
                : 0,
    tags: c.tags.slice(0, 2),
    labels: [],
    version: 1 + (i % 3),
    aiSummary:
      stage === "completed"
        ? "OCR extracted 4 named entities, 2 dates, 1 GPS coordinate. No PII redaction flags."
        : undefined,
  };
});

const eventKinds: TimelineEvent["kind"][] = [
  "evidence",
  "location",
  "person",
  "communication",
  "system",
  "note",
];
export const timelineEvents: TimelineEvent[] = Array.from({ length: 60 }).map((_, i) => {
  const c = cases[i % cases.length];
  const kind = eventKinds[i % eventKinds.length];
  return {
    id: `t_${i}`,
    caseId: c.id,
    ts: iso(i * 0.6),
    title:
      [
        "Encrypted channel opened",
        "Vehicle sighted at port",
        "Wire transfer initiated",
        "Access badge scan",
        "Document signed",
        "Email exchange logged",
        "Meeting scheduled",
        "Border crossing recorded",
        "File uploaded",
      ][i % 9] + ` — ${c.code}`,
    kind,
    actor: users[i % users.length].name,
    location: c.location,
    description: "Cross-referenced against 3 source records. Confidence within tolerance.",
    confidence: 70 + ((i * 5) % 30),
    linkedFiles: [evidenceFiles[i % evidenceFiles.length].id],
  };
});

export const graphNodes: GraphNode[] = [
  { id: "n1", label: "Elias Marek", kind: "person", risk: 88 },
  { id: "n2", label: "Halberd Holdings", kind: "org", risk: 74 },
  { id: "n3", label: "Volvo XC90 — GE·482·KL", kind: "vehicle", risk: 52 },
  { id: "n4", label: "+41 78 664 0912", kind: "phone" },
  { id: "n5", label: "e.marek@halberd.ch", kind: "email" },
  { id: "n6", label: "Zurich Freeport", kind: "location" },
  { id: "n7", label: "Wire Transfer #A812", kind: "event" },
  { id: "n8", label: "Contract_2024_034.pdf", kind: "document" },
  { id: "n9", label: "Nadia Corbin", kind: "person", risk: 61 },
  { id: "n10", label: "Nightpath LLC", kind: "org", risk: 44 },
  { id: "n11", label: "Rotterdam Terminal 7", kind: "location" },
  { id: "n12", label: "Meeting — 14 Mar", kind: "event" },
];
export const graphEdges: GraphEdge[] = [
  { id: "e1", source: "n1", target: "n2", label: "director of", strength: 1 },
  { id: "e2", source: "n1", target: "n4", label: "owns" },
  { id: "e3", source: "n1", target: "n5", label: "uses" },
  { id: "e4", source: "n1", target: "n3", label: "operates" },
  { id: "e5", source: "n2", target: "n7", label: "originated", strength: 0.8 },
  { id: "e6", source: "n2", target: "n10", label: "linked to" },
  { id: "e7", source: "n7", target: "n8", label: "referenced by" },
  { id: "e8", source: "n1", target: "n9", label: "co-signed with" },
  { id: "e9", source: "n9", target: "n10", label: "director of" },
  { id: "e10", source: "n3", target: "n6", label: "seen at" },
  { id: "e11", source: "n1", target: "n12", label: "attended" },
  { id: "e12", source: "n9", target: "n11", label: "seen at" },
];

export const people: Person[] = [
  {
    id: "p1",
    name: "Elias Marek",
    alias: "E.M.",
    role: "Director",
    risk: 88,
    phone: "+41 78 664 0912",
    email: "e.marek@halberd.ch",
    location: "Zurich, CH",
    org: "Halberd Holdings",
    caseId: "c_001",
  },
  {
    id: "p2",
    name: "Nadia Corbin",
    role: "Board member",
    risk: 61,
    email: "n.corbin@nightpath.io",
    location: "Geneva, CH",
    org: "Nightpath LLC",
    caseId: "c_001",
  },
  {
    id: "p3",
    name: "Tomasz Bell",
    role: "Courier",
    risk: 44,
    phone: "+31 6 209 44 118",
    location: "Rotterdam, NL",
    caseId: "c_002",
  },
  {
    id: "p4",
    name: "Aisha Rahman",
    role: "Auditor (witness)",
    risk: 8,
    email: "a.rahman@auditgroup.eu",
    caseId: "c_003",
  },
  {
    id: "p5",
    name: "Yuki Tanaka",
    role: "Systems admin",
    risk: 72,
    email: "y.tanaka@corp.internal",
    caseId: "c_003",
  },
];

export const vehicles: Vehicle[] = [
  {
    id: "v1",
    plate: "GE·482·KL",
    make: "Volvo",
    model: "XC90",
    color: "graphite",
    year: 2022,
    owner: "Halberd Holdings",
    sightings: 14,
    caseId: "c_001",
  },
  {
    id: "v2",
    plate: "NL-88-RJ-42",
    make: "Mercedes-Benz",
    model: "Sprinter",
    color: "white",
    year: 2019,
    sightings: 22,
    caseId: "c_002",
  },
  {
    id: "v3",
    plate: "F-AZ-4419",
    make: "Peugeot",
    model: "3008",
    color: "silver",
    year: 2021,
    owner: "Claimant #48-A",
    sightings: 3,
    caseId: "c_004",
  },
];

export const organizations: Organization[] = [
  {
    id: "o1",
    name: "Halberd Holdings",
    type: "Shell entity",
    country: "CH",
    risk: 82,
    caseId: "c_001",
  },
  {
    id: "o2",
    name: "Nightpath LLC",
    type: "Trading company",
    country: "US-DE",
    risk: 66,
    caseId: "c_001",
  },
  { id: "o3", name: "Port Authority", type: "Government", country: "NL", risk: 4, caseId: "c_002" },
];

export const tasks: Task[] = [
  {
    id: "tk1",
    caseId: "c_001",
    title: "Reconcile wire ledger against SWIFT records",
    status: "in-progress",
    priority: "high",
    assignee: "A. Chen",
    due: iso(-3),
    checklist: [
      { done: true, label: "Import ledger" },
      { done: true, label: "Normalize columns" },
      { done: false, label: "Diff vs SWIFT" },
    ],
    comments: 4,
  },
  {
    id: "tk2",
    caseId: "c_001",
    title: "Interview transcript — Session 3",
    status: "todo",
    priority: "medium",
    assignee: "S. Volkov",
    due: iso(-5),
    checklist: [],
    comments: 0,
  },
  {
    id: "tk3",
    caseId: "c_002",
    title: "License plate recognition pass on Terminal 7 CCTV",
    status: "review",
    priority: "high",
    assignee: "J. Okafor",
    due: iso(-1),
    checklist: [
      { done: true, label: "Run LPR" },
      { done: false, label: "Confirm matches" },
    ],
    comments: 2,
  },
  {
    id: "tk4",
    caseId: "c_003",
    title: "Endpoint EDR export — final scope",
    status: "done",
    priority: "medium",
    assignee: "M. Reyes",
    due: iso(2),
    checklist: [
      { done: true, label: "Scope" },
      { done: true, label: "Export" },
    ],
    comments: 6,
  },
  {
    id: "tk5",
    caseId: "c_003",
    title: "Draft executive summary v2",
    status: "in-progress",
    priority: "critical",
    assignee: "M. Reyes",
    due: iso(-2),
    checklist: [
      { done: true, label: "Outline" },
      { done: false, label: "Body" },
      { done: false, label: "Appendix" },
    ],
    comments: 3,
  },
];

export const reports: Report[] = [
  {
    id: "r1",
    caseId: "c_001",
    title: "Nightingale — Executive Summary",
    template: "Executive Summary",
    status: "ready",
    createdAt: iso(2),
    author: "M. Reyes",
    pages: 14,
  },
  {
    id: "r2",
    caseId: "c_001",
    title: "Timeline of Financial Movements",
    template: "Timeline Report",
    status: "ready",
    createdAt: iso(6),
    author: "A. Chen",
    pages: 42,
  },
  {
    id: "r3",
    caseId: "c_002",
    title: "Warehouse Breach — Evidence Report",
    template: "Evidence Report",
    status: "generating",
    createdAt: iso(0),
    author: "J. Okafor",
    pages: 0,
  },
  {
    id: "r4",
    caseId: "c_003",
    title: "Insider Threat Risk Assessment",
    template: "Risk Report",
    status: "draft",
    createdAt: iso(1),
    author: "M. Reyes",
    pages: 6,
  },
];

export const notifications: Notification[] = [
  {
    id: "nt1",
    kind: "processing",
    title: "AI processing completed",
    body: "OCR + entity extraction finished for 12 documents in EOS-2024-0142.",
    ts: iso(0.02),
    read: false,
    caseId: "c_001",
  },
  {
    id: "nt2",
    kind: "mention",
    title: "A. Chen mentioned you",
    body: '"@M.Reyes see the reconciliation diff on tab 3."',
    ts: iso(0.08),
    read: false,
    caseId: "c_001",
  },
  {
    id: "nt3",
    kind: "upload",
    title: "New evidence uploaded",
    body: "22 files added to Harbor Warehouse Incident by J. Okafor.",
    ts: iso(0.5),
    read: false,
    caseId: "c_002",
  },
  {
    id: "nt4",
    kind: "report",
    title: "Report ready",
    body: "Nightingale — Executive Summary is available.",
    ts: iso(2),
    read: true,
    caseId: "c_001",
  },
  {
    id: "nt5",
    kind: "update",
    title: "Case status changed",
    body: "EOS-2024-0128 moved to Pending Review.",
    ts: iso(3),
    read: true,
    caseId: "c_004",
  },
];

export const activity: ActivityEvent[] = [
  {
    id: "a1",
    actor: "A. Chen",
    verb: "flagged",
    target: "Contract_2024_034.pdf",
    ts: iso(0.02),
    caseId: "c_001",
  },
  {
    id: "a2",
    actor: "J. Okafor",
    verb: "uploaded 22 files to",
    target: "Harbor Warehouse Incident",
    ts: iso(0.3),
    caseId: "c_002",
  },
  {
    id: "a3",
    actor: "S. Volkov",
    verb: "closed task",
    target: "Interview session 2",
    ts: iso(0.7),
    caseId: "c_001",
  },
  {
    id: "a4",
    actor: "M. Reyes",
    verb: "generated report",
    target: "Executive Summary v2",
    ts: iso(1.4),
    caseId: "c_003",
  },
  {
    id: "a5",
    actor: "L. Nakamura",
    verb: "commented on",
    target: "Timeline event #48",
    ts: iso(2.1),
    caseId: "c_001",
  },
  {
    id: "a6",
    actor: "A. Chen",
    verb: "linked",
    target: "Elias Marek → Halberd Holdings",
    ts: iso(2.5),
    caseId: "c_001",
  },
];

export const storageStats = {
  totalGb: 512,
  usedGb: 318.4,
  breakdown: [
    { label: "Video", value: 168, color: "var(--chart-1)" },
    { label: "Documents", value: 74, color: "var(--chart-2)" },
    { label: "Images", value: 41, color: "var(--chart-3)" },
    { label: "Audio", value: 22, color: "var(--chart-4)" },
    { label: "Other", value: 13, color: "var(--chart-5)" },
  ],
};

export const processingActivity = Array.from({ length: 14 }).map((_, i) => ({
  day: `D-${13 - i}`,
  processed: 40 + Math.floor(Math.random() * 120),
  failed: Math.floor(Math.random() * 6),
}));

export const riskHeatmap = Array.from({ length: 7 }).map((_, r) =>
  Array.from({ length: 24 }).map((_, c) => Math.floor(Math.random() * 100)),
);
