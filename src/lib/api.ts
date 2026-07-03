import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type CaseRow = Database["public"]["Tables"]["cases"]["Row"];
export type EvidenceRow = Database["public"]["Tables"]["evidence"]["Row"];
export type TaskRow = Database["public"]["Tables"]["tasks"]["Row"];
export type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];
export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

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
  // add creator as member
  await supabase.from("case_members").insert({ case_id: data.id, user_id: uid, role: "owner" });
  return data;
}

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

export async function listTasks(caseId?: string) {
  let q = supabase.from("tasks").select("*").order("created_at", { ascending: false });
  if (caseId) q = q.eq("case_id", caseId);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function updateTaskStatus(id: string, status: TaskRow["status"]) {
  const { error } = await supabase.from("tasks").update({ status }).eq("id", id);
  if (error) throw error;
}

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

export async function getMyProfile(): Promise<ProfileRow | null> {
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes.user?.id;
  if (!uid) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
  return data;
}
