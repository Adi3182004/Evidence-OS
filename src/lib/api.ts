import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type CaseRow = Database["public"]["Tables"]["cases"]["Row"];
export type EvidenceRow = Database["public"]["Tables"]["evidence"]["Row"];
export type TaskRow = Database["public"]["Tables"]["tasks"]["Row"];
export type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];
export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type PersonRow = Database["public"]["Tables"]["people"]["Row"];
export type OrganizationRow = Database["public"]["Tables"]["organizations"]["Row"];
export type VehicleRow = Database["public"]["Tables"]["vehicles"]["Row"];
export type LocationRow = Database["public"]["Tables"]["locations"]["Row"];
export type TimelineEventRow = Database["public"]["Tables"]["timeline_events"]["Row"];
export type RelationshipRow = Database["public"]["Tables"]["relationships"]["Row"];
export type ReportRow = Database["public"]["Tables"]["reports"]["Row"];
export type ProcessingJobRow = Database["public"]["Tables"]["processing_jobs"]["Row"];
export type AuditRow = Database["public"]["Tables"]["audit_log"]["Row"];
export type CommentRow = Database["public"]["Tables"]["comments"]["Row"];
export type SavedViewRow = Database["public"]["Tables"]["saved_views"]["Row"];
export type CaseInviteRow = Database["public"]["Tables"]["case_invites"]["Row"];
export type CaseMemberRow = Database["public"]["Tables"]["case_members"]["Row"];
export type AnnotationRow = Database["public"]["Tables"]["annotations"]["Row"];

// ---------- Annotations ----------
export async function listAnnotations(evidenceId: string) {
  const { data, error } = await supabase
    .from("annotations")
    .select("*")
    .eq("evidence_id", evidenceId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}
export async function createAnnotation(input: {
  case_id: string;
  evidence_id: string;
  kind?: string;
  page?: number | null;
  timestamp_ms?: number | null;
  region?: { x: number; y: number; w: number; h: number } | null;
  color?: string;
  label?: string | null;
  body?: string | null;
}) {
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes.user?.id;
  if (!uid) throw new Error("Not signed in");
  const { data, error } = await supabase
    .from("annotations")
    .insert({
      case_id: input.case_id,
      evidence_id: input.evidence_id,
      author_id: uid,
      kind: input.kind ?? "region",
      page: input.page ?? null,
      timestamp_ms: input.timestamp_ms ?? null,
      region: (input.region ?? null) as any,
      color: input.color ?? "#22d3ee",
      label: input.label ?? null,
      body: input.body ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}
export async function deleteAnnotation(id: string) {
  const { error } = await supabase.from("annotations").delete().eq("id", id);
  if (error) throw error;
}
export async function signedEvidenceUrl(path: string, ttl = 600) {
  const { data, error } = await supabase.storage.from("evidence").createSignedUrl(path, ttl);
  if (error) throw error;
  return data.signedUrl;
}

// ---------- Cases ----------
export async function listCases() {
  const { data, error } = await supabase
    .from("cases")
    .select("*")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}
export async function getCase(id: string) {
  const { data, error } = await supabase.from("cases").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}
export async function createCase(input: {
  code: string;
  title: string;
  description?: string;
  priority?: CaseRow["priority"];
  location?: string;
}) {
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes.user?.id;
  if (!uid) throw new Error("Not signed in");
  const { data, error } = await supabase
    .from("cases")
    .insert({ ...input, owner_id: uid })
    .select()
    .single();
  if (error) throw error;
  await supabase.from("case_members").insert({ case_id: data.id, user_id: uid, role: "owner" });
  return data;
}
export async function updateCase(id: string, patch: Partial<CaseRow>) {
  const { error } = await supabase.from("cases").update(patch).eq("id", id);
  if (error) throw error;
}

// ---------- Evidence ----------
export async function listEvidence(caseId: string) {
  const { data, error } = await supabase
    .from("evidence")
    .select("*")
    .eq("case_id", caseId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}
export async function uploadEvidence(caseId: string, file: File) {
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes.user?.id;
  if (!uid) throw new Error("Not signed in");
  const path = `${caseId}/${crypto.randomUUID()}-${file.name}`;
  const { error: upErr } = await supabase.storage.from("evidence").upload(path, file);
  if (upErr) throw upErr;
  const kind = inferKind(file);
  const { data, error } = await supabase
    .from("evidence")
    .insert({
      case_id: caseId,
      name: file.name,
      size: file.size,
      kind,
      storage_path: path,
      uploaded_by: uid,
      processing: "uploaded",
    })
    .select()
    .single();
  if (error) throw error;
  // Kick off simulated processing pipeline (client-side, records via RLS)
  void startProcessingPipeline(caseId, data.id, kind);
  return data;
}

function inferKind(file: File): EvidenceRow["kind"] {
  const t = file.type;
  if (t.startsWith("image/")) return "image";
  if (t.startsWith("video/")) return "video";
  if (t.startsWith("audio/")) return "audio";
  if (t === "application/pdf") return "pdf";
  if (t.includes("spreadsheet") || t.includes("excel")) return "spreadsheet";
  if (t.includes("word") || t.includes("document")) return "document";
  if (t.startsWith("text/")) return "text";
  return "other";
}

// ---------- Processing pipeline (client-side simulator writing real rows) ----------
const stagesFor = (kind: EvidenceRow["kind"]): string[] => {
  switch (kind) {
    case "image":
      return ["hash", "vision", "ocr", "faces", "index"];
    case "video":
      return ["hash", "transcode", "scenes", "faces", "index"];
    case "audio":
      return ["hash", "transcribe", "diarize", "index"];
    case "pdf":
    case "document":
    case "text":
      return ["hash", "ocr", "extract", "summarize", "index"];
    default:
      return ["hash", "extract", "index"];
  }
};

export async function startProcessingPipeline(
  caseId: string,
  evidenceId: string,
  kind: EvidenceRow["kind"],
) {
  const stages = stagesFor(kind);
  await supabase
    .from("evidence")
    .update({ processing: "queued", progress: 0 })
    .eq("id", evidenceId);
  for (let i = 0; i < stages.length; i++) {
    const stage = stages[i];
    const { data: job } = await supabase
      .from("processing_jobs")
      .insert({
        case_id: caseId,
        evidence_id: evidenceId,
        stage,
        status: "running",
        progress: 0,
        started_at: new Date().toISOString(),
      })
      .select()
      .single();
    await supabase
      .from("evidence")
      .update({
        processing: "processing",
        progress: Math.round((i / stages.length) * 100),
      })
      .eq("id", evidenceId);
    // simulate work
    await new Promise((r) => setTimeout(r, 800 + Math.random() * 900));
    if (job) {
      await supabase
        .from("processing_jobs")
        .update({
          status: "completed",
          progress: 100,
          completed_at: new Date().toISOString(),
          result: { note: `${stage} finished` },
        })
        .eq("id", job.id);
    }
  }
  await supabase
    .from("evidence")
    .update({ processing: "completed", progress: 100 })
    .eq("id", evidenceId);
}

export async function listProcessingJobs(caseId: string) {
  const { data, error } = await supabase
    .from("processing_jobs")
    .select("*")
    .eq("case_id", caseId)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return data ?? [];
}

// ---------- Tasks ----------
export async function listTasks(caseId?: string) {
  let q = supabase.from("tasks").select("*").order("created_at", { ascending: false });
  if (caseId) q = q.eq("case_id", caseId);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}
export async function createTask(input: {
  case_id: string;
  title: string;
  description?: string;
  priority?: TaskRow["priority"];
  assignee_id?: string | null;
  due_date?: string | null;
}) {
  const { data, error } = await supabase.from("tasks").insert(input).select().single();
  if (error) throw error;
  return data;
}
export async function updateTaskStatus(id: string, status: TaskRow["status"]) {
  const { error } = await supabase.from("tasks").update({ status }).eq("id", id);
  if (error) throw error;
}
export async function deleteTask(id: string) {
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) throw error;
}

// ---------- Notifications ----------
export async function listNotifications() {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return data ?? [];
}
export async function markNotificationRead(id: string) {
  await supabase.from("notifications").update({ read: true }).eq("id", id);
}
export async function markAllNotificationsRead() {
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes.user?.id;
  if (!uid) return;
  await supabase.from("notifications").update({ read: true }).eq("user_id", uid).eq("read", false);
}

// ---------- People / Orgs / Vehicles / Locations ----------
export async function listPeople(caseId: string) {
  const { data, error } = await supabase
    .from("people")
    .select("*")
    .eq("case_id", caseId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}
export async function createPerson(
  input: Omit<Database["public"]["Tables"]["people"]["Insert"], "id" | "created_at">,
) {
  const { data, error } = await supabase.from("people").insert(input).select().single();
  if (error) throw error;
  return data;
}
export async function deletePerson(id: string) {
  await supabase.from("people").delete().eq("id", id);
}

export async function listOrgs(caseId: string) {
  const { data, error } = await supabase
    .from("organizations")
    .select("*")
    .eq("case_id", caseId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}
export async function createOrg(
  input: Omit<Database["public"]["Tables"]["organizations"]["Insert"], "id" | "created_at">,
) {
  const { data, error } = await supabase.from("organizations").insert(input).select().single();
  if (error) throw error;
  return data;
}
export async function deleteOrg(id: string) {
  await supabase.from("organizations").delete().eq("id", id);
}

export async function listVehicles(caseId: string) {
  const { data, error } = await supabase
    .from("vehicles")
    .select("*")
    .eq("case_id", caseId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}
export async function createVehicle(
  input: Omit<Database["public"]["Tables"]["vehicles"]["Insert"], "id" | "created_at">,
) {
  const { data, error } = await supabase.from("vehicles").insert(input).select().single();
  if (error) throw error;
  return data;
}
export async function deleteVehicle(id: string) {
  await supabase.from("vehicles").delete().eq("id", id);
}

export async function listLocations(caseId: string) {
  const { data, error } = await supabase
    .from("locations")
    .select("*")
    .eq("case_id", caseId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}
export async function createLocation(
  input: Omit<Database["public"]["Tables"]["locations"]["Insert"], "id" | "created_at">,
) {
  const { data, error } = await supabase.from("locations").insert(input).select().single();
  if (error) throw error;
  return data;
}
export async function deleteLocation(id: string) {
  await supabase.from("locations").delete().eq("id", id);
}

// ---------- Timeline ----------
export async function listTimeline(caseId: string) {
  const { data, error } = await supabase
    .from("timeline_events")
    .select("*")
    .eq("case_id", caseId)
    .order("ts", { ascending: true });
  if (error) throw error;
  return data ?? [];
}
export async function createTimelineEvent(
  input: Omit<Database["public"]["Tables"]["timeline_events"]["Insert"], "id" | "created_at">,
) {
  const { data, error } = await supabase.from("timeline_events").insert(input).select().single();
  if (error) throw error;
  return data;
}
export async function deleteTimelineEvent(id: string) {
  await supabase.from("timeline_events").delete().eq("id", id);
}

// ---------- Relationships / Graph ----------
export async function listRelationships(caseId: string) {
  const { data, error } = await supabase.from("relationships").select("*").eq("case_id", caseId);
  if (error) throw error;
  return data ?? [];
}
export async function createRelationship(
  input: Omit<Database["public"]["Tables"]["relationships"]["Insert"], "id" | "created_at">,
) {
  const { data, error } = await supabase.from("relationships").insert(input).select().single();
  if (error) throw error;
  return data;
}

// ---------- Reports ----------
export async function listReports(caseId?: string) {
  let q = supabase.from("reports").select("*").order("created_at", { ascending: false });
  if (caseId) q = q.eq("case_id", caseId);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}
export async function createReport(input: {
  case_id: string;
  template: string;
  title: string;
  pages?: number;
}) {
  const { data: userRes } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("reports")
    .insert({
      ...input,
      author_id: userRes.user?.id,
      status: "generating",
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}
export async function finalizeReport(id: string, pages: number) {
  await supabase.from("reports").update({ status: "ready", pages }).eq("id", id);
}

// ---------- Audit ----------
export async function listAudit(caseId?: string) {
  let q = supabase
    .from("audit_log")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (caseId) q = q.eq("case_id", caseId);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

// ---------- Profile ----------
export async function getMyProfile(): Promise<ProfileRow | null> {
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes.user?.id;
  if (!uid) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
  return data;
}

// ---------- Comments ----------
export async function listComments(caseId: string, evidenceId?: string | null) {
  let q = supabase
    .from("comments")
    .select("*")
    .eq("case_id", caseId)
    .order("created_at", { ascending: true });
  if (evidenceId) q = q.eq("evidence_id", evidenceId);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}
export async function createComment(input: {
  case_id: string;
  body: string;
  evidence_id?: string | null;
  parent_id?: string | null;
}) {
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes.user?.id;
  if (!uid) throw new Error("Not signed in");
  const { data, error } = await supabase
    .from("comments")
    .insert({ ...input, author_id: uid })
    .select()
    .single();
  if (error) throw error;
  return data;
}
export async function deleteComment(id: string) {
  const { error } = await supabase.from("comments").delete().eq("id", id);
  if (error) throw error;
}

// ---------- Case members ----------
export async function listCaseMembers(caseId: string) {
  const { data, error } = await supabase.from("case_members").select("*").eq("case_id", caseId);
  if (error) throw error;
  return data ?? [];
}
export async function removeCaseMember(caseId: string, userId: string) {
  const { error } = await supabase
    .from("case_members")
    .delete()
    .eq("case_id", caseId)
    .eq("user_id", userId);
  if (error) throw error;
}
export async function updateCaseMemberRole(caseId: string, userId: string, role: string) {
  const { error } = await supabase
    .from("case_members")
    .update({ role })
    .eq("case_id", caseId)
    .eq("user_id", userId);
  if (error) throw error;
}

// ---------- Case invites ----------
export async function listCaseInvites(caseId: string) {
  const { data, error } = await supabase
    .from("case_invites")
    .select("*")
    .eq("case_id", caseId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}
export async function createCaseInvite(input: { case_id: string; email: string; role?: string }) {
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes.user?.id;
  if (!uid) throw new Error("Not signed in");
  const { data, error } = await supabase
    .from("case_invites")
    .insert({
      case_id: input.case_id,
      email: input.email.toLowerCase(),
      role: input.role ?? "investigator",
      invited_by: uid,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}
export async function revokeCaseInvite(id: string) {
  const { error } = await supabase.from("case_invites").delete().eq("id", id);
  if (error) throw error;
}

// ---------- Saved views ----------
export async function listSavedViews(kind?: string) {
  let q = supabase.from("saved_views").select("*").order("updated_at", { ascending: false });
  if (kind) q = q.eq("kind", kind);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}
export async function createSavedView(input: { name: string; kind: string; query: any }) {
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes.user?.id;
  if (!uid) throw new Error("Not signed in");
  const { data, error } = await supabase
    .from("saved_views")
    .insert({ ...input, user_id: uid })
    .select()
    .single();
  if (error) throw error;
  return data;
}
export async function deleteSavedView(id: string) {
  const { error } = await supabase.from("saved_views").delete().eq("id", id);
  if (error) throw error;
}

// ---------- Report file signed URL ----------
export async function signedReportUrl(path: string, ttl = 300) {
  const { data, error } = await supabase.storage.from("reports").createSignedUrl(path, ttl);
  if (error) throw error;
  return data.signedUrl;
}

// ---------- Global search ----------
export async function globalSearch(term: string) {
  const q = term.trim();
  if (!q) return { cases: [], evidence: [], people: [], vehicles: [], orgs: [] };
  const like = `%${q}%`;
  const [cases, evidence, people, vehicles, orgs] = await Promise.all([
    supabase
      .from("cases")
      .select("id,code,title,priority,status")
      .or(`title.ilike.${like},code.ilike.${like},description.ilike.${like}`)
      .limit(20),
    supabase
      .from("evidence")
      .select("id,case_id,name,kind,hash,ai_summary")
      .or(
        `name.ilike.${like},ai_summary.ilike.${like},ocr_text.ilike.${like},transcript.ilike.${like}`,
      )
      .limit(20),
    supabase
      .from("people")
      .select("id,case_id,name,role,organization")
      .or(`name.ilike.${like},role.ilike.${like},organization.ilike.${like}`)
      .limit(20),
    supabase
      .from("vehicles")
      .select("id,case_id,plate,make,model,owner")
      .or(`plate.ilike.${like},owner.ilike.${like},make.ilike.${like}`)
      .limit(20),
    supabase
      .from("organizations")
      .select("id,case_id,name,type,country")
      .or(`name.ilike.${like},type.ilike.${like}`)
      .limit(20),
  ]);
  return {
    cases: cases.data ?? [],
    evidence: evidence.data ?? [],
    people: people.data ?? [],
    vehicles: vehicles.data ?? [],
    orgs: orgs.data ?? [],
  };
}
