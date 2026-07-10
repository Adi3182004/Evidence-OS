// EVIDENCE OS — shared domain types
export type Priority = "low" | "medium" | "high" | "critical";
export type CaseStatus = "open" | "active" | "pending" | "closed" | "archived";
export type EvidenceStatus = "new" | "verified" | "flagged" | "chain-broken";
export type ProcessingStage =
  "uploaded" | "queued" | "processing" | "completed" | "failed" | "cancelled";
export type Role = "administrator" | "investigator" | "analyst" | "viewer" | "guest";
export type FileKind =
  | "image"
  | "video"
  | "audio"
  | "pdf"
  | "document"
  | "spreadsheet"
  | "email"
  | "archive"
  | "log"
  | "text"
  | "other";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarColor: string;
  initials: string;
}

export interface Tag {
  id: string;
  label: string;
  color: string;
}

export interface Case {
  id: string;
  code: string;
  title: string;
  description: string;
  priority: Priority;
  status: CaseStatus;
  owner: User;
  team: User[];
  tags: string[];
  location: string;
  startDate: string;
  endDate?: string;
  evidenceCount: number;
  filesCount: number;
  timelineEvents: number;
  peopleCount: number;
  vehiclesCount: number;
  progress: number;
  risk: number; // 0-100
  pinned?: boolean;
  updatedAt: string;
}

export interface EvidenceFile {
  id: string;
  caseId: string;
  name: string;
  kind: FileKind;
  size: number;
  hash: string;
  uploadedBy: string;
  uploadedAt: string;
  status: EvidenceStatus;
  processing: ProcessingStage;
  progress: number;
  tags: string[];
  labels: string[];
  bookmarked?: boolean;
  thumbnail?: string;
  version: number;
  aiSummary?: string;
}

export interface TimelineEvent {
  id: string;
  caseId: string;
  ts: string; // ISO
  title: string;
  kind: "evidence" | "location" | "person" | "communication" | "system" | "note";
  actor?: string;
  location?: string;
  description?: string;
  confidence?: number;
  linkedFiles?: string[];
}

export interface GraphNode {
  id: string;
  label: string;
  kind:
    "person" | "org" | "vehicle" | "phone" | "email" | "location" | "event" | "document" | "case";
  risk?: number;
  meta?: Record<string, string>;
}
export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  strength?: number;
}

export interface Person {
  id: string;
  name: string;
  alias?: string;
  role: string;
  risk: number;
  phone?: string;
  email?: string;
  location?: string;
  org?: string;
  caseId: string;
}
export interface Vehicle {
  id: string;
  plate: string;
  make: string;
  model: string;
  color: string;
  year: number;
  owner?: string;
  sightings: number;
  caseId: string;
}
export interface Organization {
  id: string;
  name: string;
  type: string;
  country: string;
  risk: number;
  caseId: string;
}
export interface Task {
  id: string;
  caseId: string;
  title: string;
  description?: string;
  status: "todo" | "in-progress" | "review" | "done";
  priority: Priority;
  assignee: string;
  due: string;
  checklist: { done: boolean; label: string }[];
  comments: number;
}
export interface Report {
  id: string;
  caseId: string;
  title: string;
  template: string;
  status: "draft" | "generating" | "ready";
  createdAt: string;
  author: string;
  pages: number;
}
export interface Notification {
  id: string;
  kind: "processing" | "upload" | "comment" | "report" | "mention" | "update";
  title: string;
  body: string;
  ts: string;
  read: boolean;
  caseId?: string;
}
export interface ActivityEvent {
  id: string;
  actor: string;
  verb: string;
  target: string;
  ts: string;
  caseId?: string;
}
