import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type CaseRow = Database["public"]["Tables"]["cases"]["Row"];

let _cachedIsDemo: boolean | null = null;
export async function checkIsDemoUser(): Promise<boolean> {
  if (_cachedIsDemo !== null) return _cachedIsDemo;
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    _cachedIsDemo = true;
    return true;
  }
  const isDemo = data.user.email === "analyst@evidenceos.demo" || 
                 (typeof window !== "undefined" && localStorage.getItem("EVIDENCEOS_MODE") === "local_demo");
  _cachedIsDemo = isDemo;
  return isDemo;
}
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
  const isDemo = await checkIsDemoUser();
  if (!isDemo) return data ?? [];
  if (!data || data.length === 0) {
    return [
      {
        id: "c0667b6f-d73c-4304-ac54-e416682019d9",
        code: "CASE-001",
        title: "Project Nightfall: Warehouse Security",
        description: "Investigation into suspicious night-time loading dock activities and motion alarm triggers.",
        priority: "critical",
        status: "open",
        location: "Mumbai HQ",
        risk: 85,
        progress: 65,
        created_at: "2026-07-08T09:00:00Z",
        updated_at: "2026-07-08T18:00:00Z",
        owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
      },
      {
        id: "c0667b6f-d73c-4304-ac54-e416682019d2",
        code: "CASE-002",
        title: "Operation Papertrail: Port Transit Stamps",
        description: "Audit and forensic review into shipping invoice alterations and falsified port customs stamps.",
        priority: "high",
        status: "closed",
        location: "Port Terminal B",
        risk: 90,
        progress: 100,
        created_at: "2026-05-10T08:00:00Z",
        updated_at: "2026-06-15T16:30:00Z",
        owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
      },
      {
        id: "c0667b6f-d73c-4304-ac54-e416682019d3",
        code: "CASE-003",
        title: "Operation Signal Echo: Espionage",
        description: "Review of encrypted network payload spikes and unauthorized external IP routing logs.",
        priority: "medium",
        status: "archived",
        location: "Colaba Data Center",
        risk: 45,
        progress: 100,
        created_at: "2026-02-15T10:00:00Z",
        updated_at: "2026-04-01T12:00:00Z",
        owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
      },
      {
        id: "c0667b6f-d73c-4304-ac54-e416682019d4",
        code: "CASE-004",
        title: "Operation Gridlock: Supply Chain Theft",
        description: "Investigation into stolen cargo shipments at the logistics depot. Fleet telemetry logs were disabled.",
        priority: "high",
        status: "closed",
        location: "Logistics Depot A",
        risk: 80,
        progress: 100,
        created_at: "2026-03-01T08:00:00Z",
        updated_at: "2026-04-10T15:00:00Z",
        owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
      },
      {
        id: "c0667b6f-d73c-4304-ac54-e416682019d5",
        code: "CASE-005",
        title: "Operation Silent Rogue: Executive Extortion",
        description: "Forensic analysis of ransomware footprints and keylogger payloads on executive endpoint host systems.",
        priority: "critical",
        status: "closed",
        location: "Mumbai HQ",
        risk: 95,
        progress: 100,
        created_at: "2026-01-15T10:00:00Z",
        updated_at: "2026-02-28T17:30:00Z",
        owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
      },
      {
        id: "c0667b6f-d73c-4304-ac54-e416682019d6",
        code: "CASE-006",
        title: "Operation Sandstorm: Vendor Kickbacks",
        description: "Compliance audit and bank statements analysis tracking unauthorized off-books payment lines.",
        priority: "medium",
        status: "archived",
        location: "Corporate HQ",
        risk: 50,
        progress: 100,
        created_at: "2024-05-10T09:00:00Z",
        updated_at: "2025-05-10T12:00:00Z",
        owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
      },
      {
        id: "c0667b6f-d73c-4304-ac54-e416682019d7",
        code: "CASE-007",
        title: "Operation Phantom IP: Cloud Exfiltration",
        description: "Review of high-volume API requests transferring user tables to external Tor relay nodes.",
        priority: "high",
        status: "archived",
        location: "AWS Mumbai Region",
        risk: 60,
        progress: 100,
        created_at: "2025-11-01T08:00:00Z",
        updated_at: "2026-01-10T14:00:00Z",
        owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
      }
    ] as any[];
  }
  let finalCases = [...data];
  
  // Make sure all these cases exist in our finalCases array to guarantee presence
  const requiredCaseIds = [
    "c0667b6f-d73c-4304-ac54-e416682019d2",
    "c0667b6f-d73c-4304-ac54-e416682019d3",
    "c0667b6f-d73c-4304-ac54-e416682019d4",
    "c0667b6f-d73c-4304-ac54-e416682019d5",
    "c0667b6f-d73c-4304-ac54-e416682019d6",
    "c0667b6f-d73c-4304-ac54-e416682019d7"
  ];
  
  const caseTemplates: Record<string, any> = {
    "c0667b6f-d73c-4304-ac54-e416682019d2": {
      id: "c0667b6f-d73c-4304-ac54-e416682019d2",
      code: "CASE-002",
      title: "Operation Papertrail: Port Transit Stamps",
      description: "Audit and forensic review into shipping invoice alterations and falsified port customs stamps.",
      priority: "high",
      status: "closed",
      location: "Port Terminal B",
      risk: 90,
      progress: 100,
      created_at: "2026-05-10T08:00:00Z",
      updated_at: "2026-06-15T16:30:00Z",
      owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
    },
    "c0667b6f-d73c-4304-ac54-e416682019d3": {
      id: "c0667b6f-d73c-4304-ac54-e416682019d3",
      code: "CASE-003",
      title: "Operation Signal Echo: Espionage",
      description: "Review of encrypted network payload spikes and unauthorized external IP routing logs.",
      priority: "medium",
      status: "archived",
      location: "Colaba Data Center",
      risk: 45,
      progress: 100,
      created_at: "2026-02-15T10:00:00Z",
      updated_at: "2026-04-01T12:00:00Z",
      owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
    },
    "c0667b6f-d73c-4304-ac54-e416682019d4": {
      id: "c0667b6f-d73c-4304-ac54-e416682019d4",
      code: "CASE-004",
      title: "Operation Gridlock: Supply Chain Theft",
      description: "Investigation into stolen cargo shipments at the logistics depot. Fleet telemetry logs were disabled.",
      priority: "high",
      status: "closed",
      location: "Logistics Depot A",
      risk: 80,
      progress: 100,
      created_at: "2026-03-01T08:00:00Z",
      updated_at: "2026-04-10T15:00:00Z",
      owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
    },
    "c0667b6f-d73c-4304-ac54-e416682019d5": {
      id: "c0667b6f-d73c-4304-ac54-e416682019d5",
      code: "CASE-005",
      title: "Operation Silent Rogue: Executive Extortion",
      description: "Forensic analysis of ransomware footprints and keylogger payloads on executive endpoint host systems.",
      priority: "critical",
      status: "closed",
      location: "Mumbai HQ",
      risk: 95,
      progress: 100,
      created_at: "2026-01-15T10:00:00Z",
      updated_at: "2026-02-28T17:30:00Z",
      owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
    },
    "c0667b6f-d73c-4304-ac54-e416682019d6": {
      id: "c0667b6f-d73c-4304-ac54-e416682019d6",
      code: "CASE-006",
      title: "Operation Sandstorm: Vendor Kickbacks",
      description: "Compliance audit and bank statements analysis tracking unauthorized off-books payment lines.",
      priority: "medium",
      status: "archived",
      location: "Corporate HQ",
      risk: 50,
      progress: 100,
      created_at: "2024-05-10T09:00:00Z",
      updated_at: "2025-05-10T12:00:00Z",
      owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
    },
    "c0667b6f-d73c-4304-ac54-e416682019d7": {
      id: "c0667b6f-d73c-4304-ac54-e416682019d7",
      code: "CASE-007",
      title: "Operation Phantom IP: Cloud Exfiltration",
      description: "Review of high-volume API requests transferring user tables to external Tor relay nodes.",
      priority: "high",
      status: "archived",
      location: "AWS Mumbai Region",
      risk: 60,
      progress: 100,
      created_at: "2025-11-01T08:00:00Z",
      updated_at: "2026-01-10T14:00:00Z",
      owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
    }
  };

  requiredCaseIds.forEach((id) => {
    if (!finalCases.some((c) => c.id === id || c.code === caseTemplates[id].code)) {
      finalCases.push(caseTemplates[id]);
    }
  });
  
  // Force map statuses so that in demo mode they always align as closed/archived
  return finalCases.map((c) => {
    if (c.code === "CASE-002") {
      return { ...c, status: "closed", title: "Operation Papertrail: Port Transit Stamps" };
    }
    if (c.code === "CASE-003") {
      return { ...c, status: "archived", title: "Operation Signal Echo: Espionage" };
    }
    return c;
  });
}
export async function getCase(id: string) {
  const { data, error } = await supabase.from("cases").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) {
    const isDemo = await checkIsDemoUser();
    if (isDemo) {
      if (id === "c0667b6f-d73c-4304-ac54-e416682019d2") {
        return {
          id: "c0667b6f-d73c-4304-ac54-e416682019d2",
          code: "CASE-002",
          title: "Operation Papertrail: Port Transit Stamps",
          description: "Audit and forensic review into shipping invoice alterations and falsified port customs stamps.",
          priority: "high",
          status: "closed",
          location: "Port Terminal B",
          risk: 90,
          progress: 100,
          created_at: "2026-05-10T08:00:00Z",
          updated_at: "2026-06-15T16:30:00Z",
          owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
        } as any;
      }
      if (id === "c0667b6f-d73c-4304-ac54-e416682019d3") {
        return {
          id: "c0667b6f-d73c-4304-ac54-e416682019d3",
          code: "CASE-003",
          title: "Operation Signal Echo: Espionage",
          description: "Review of encrypted network payload spikes and unauthorized external IP routing logs.",
          priority: "medium",
          status: "archived",
          location: "Colaba Data Center",
          risk: 45,
          progress: 100,
          created_at: "2026-02-15T10:00:00Z",
          updated_at: "2026-04-01T12:00:00Z",
          owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
        } as any;
      }
      if (id === "c0667b6f-d73c-4304-ac54-e416682019d4") {
        return {
          id: "c0667b6f-d73c-4304-ac54-e416682019d4",
          code: "CASE-004",
          title: "Operation Gridlock: Supply Chain Theft",
          description: "Investigation into stolen cargo shipments at the logistics depot. Fleet telemetry logs were disabled.",
          priority: "high",
          status: "closed",
          location: "Logistics Depot A",
          risk: 80,
          progress: 100,
          created_at: "2026-03-01T08:00:00Z",
          updated_at: "2026-04-10T15:00:00Z",
          owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
        } as any;
      }
      if (id === "c0667b6f-d73c-4304-ac54-e416682019d5") {
        return {
          id: "c0667b6f-d73c-4304-ac54-e416682019d5",
          code: "CASE-005",
          title: "Operation Silent Rogue: Executive Extortion",
          description: "Forensic analysis of ransomware footprints and keylogger payloads on executive endpoint host systems.",
          priority: "critical",
          status: "closed",
          location: "Mumbai HQ",
          risk: 95,
          progress: 100,
          created_at: "2026-01-15T10:00:00Z",
          updated_at: "2026-02-28T17:30:00Z",
          owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
        } as any;
      }
      if (id === "c0667b6f-d73c-4304-ac54-e416682019d6") {
        return {
          id: "c0667b6f-d73c-4304-ac54-e416682019d6",
          code: "CASE-006",
          title: "Operation Sandstorm: Vendor Kickbacks",
          description: "Compliance audit and bank statements analysis tracking unauthorized off-books payment lines.",
          priority: "medium",
          status: "archived",
          location: "Corporate HQ",
          risk: 50,
          progress: 100,
          created_at: "2024-05-10T09:00:00Z",
          updated_at: "2025-05-10T12:00:00Z",
          owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
        } as any;
      }
      if (id === "c0667b6f-d73c-4304-ac54-e416682019d7") {
        return {
          id: "c0667b6f-d73c-4304-ac54-e416682019d7",
          code: "CASE-007",
          title: "Operation Phantom IP: Cloud Exfiltration",
          description: "Review of high-volume API requests transferring user tables to external Tor relay nodes.",
          priority: "high",
          status: "archived",
          location: "AWS Mumbai Region",
          risk: 60,
          progress: 100,
          created_at: "2025-11-01T08:00:00Z",
          updated_at: "2026-01-10T14:00:00Z",
          owner_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
        } as any;
      }
    }
  }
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
  const isDemo = await checkIsDemoUser();
  if (!isDemo) return data ?? [];
  if (!data || data.length === 0) {
    if (caseId === "c0667b6f-d73c-4304-ac54-e416682019d2") { // CASE-002
      return [
        { id: "e-inv", case_id: caseId, name: "transit_invoices_q2.xlsx", size: 1204500, kind: "spreadsheet", storage_path: "evidence/transit_invoices_q2.xlsx", uploaded_by: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", processing: "completed", created_at: "2026-05-12T09:00:00Z", ai_summary: "Shipping freight invoices identifying pricing mismatch overrides.", ocr_text: null, transcript: null, progress: 100, thumbnail_path: null, embeddings_path: null, error: null },
        { id: "e-log", case_id: caseId, name: "terminal_b_cctv_logs.csv", size: 45012, kind: "spreadsheet", storage_path: "evidence/terminal_b_cctv_logs.csv", uploaded_by: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", processing: "completed", created_at: "2026-05-15T10:30:00Z", ai_summary: "Automated gate entrance logs for vehicles swiping at Sector B.", ocr_text: null, transcript: null, progress: 100, thumbnail_path: null, embeddings_path: null, error: null }
      ] as any[];
    }
    if (caseId === "c0667b6f-d73c-4304-ac54-e416682019d3") { // CASE-003
      return [
        { id: "e-pcap", case_id: caseId, name: "espionage_network_capture.pcap", size: 4194304, kind: "other", storage_path: "evidence/espionage_network_capture.pcap", uploaded_by: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", processing: "completed", created_at: "2026-02-18T14:00:00Z", ai_summary: "Packet dump records matching suspicious external data transfer triggers.", ocr_text: null, transcript: null, progress: 100, thumbnail_path: null, embeddings_path: null, error: null }
      ] as any[];
    }
    if (caseId === "c0667b6f-d73c-4304-ac54-e416682019d4") { // CASE-004
      return [
        { id: "e-cctv-grid", case_id: caseId, name: "cargo_depot_cctv_clip.mp4", size: 15400000, kind: "video", storage_path: "evidence/cargo_depot_cctv_clip.mp4", uploaded_by: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", processing: "completed", created_at: "2026-03-05T09:00:00Z", ai_summary: "CCTV clip from cargo depot showing unloading gate fences.", ocr_text: null, transcript: null, progress: 100, thumbnail_path: null, embeddings_path: null, error: null },
        { id: "e-tele-grid", case_id: caseId, name: "fleet_telemetry_jan.csv", size: 245000, kind: "spreadsheet", storage_path: "evidence/fleet_telemetry_jan.csv", uploaded_by: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", processing: "completed", created_at: "2026-03-12T10:30:00Z", ai_summary: "Route tracking logs for supply chain fleet trucks.", ocr_text: null, transcript: null, progress: 100, thumbnail_path: null, embeddings_path: null, error: null }
      ] as any[];
    }
    if (caseId === "c0667b6f-d73c-4304-ac54-e416682019d5") { // CASE-005
      return [
        { id: "e-eml-rogue", case_id: caseId, name: "extortion_email_payload.eml", size: 15000, kind: "document", storage_path: "evidence/extortion_email_payload.eml", uploaded_by: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", processing: "completed", created_at: "2026-01-20T10:00:00Z", ai_summary: "Phishing mail layout with malicious script attachments.", ocr_text: null, transcript: null, progress: 100, thumbnail_path: null, embeddings_path: null, error: null },
        { id: "e-mem-rogue", case_id: caseId, name: "host_memory_dump.bin", size: 104857600, kind: "other", storage_path: "evidence/host_memory_dump.bin", uploaded_by: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", processing: "completed", created_at: "2026-01-22T14:30:00Z", ai_summary: "Workstation memory scan containing infected system process segments.", ocr_text: null, transcript: null, progress: 100, thumbnail_path: null, embeddings_path: null, error: null }
      ] as any[];
    }
    if (caseId === "c0667b6f-d73c-4304-ac54-e416682019d6") { // CASE-006
      return [
        { id: "e-audit-sand", case_id: caseId, name: "vendor_audit_ledger_2024.xlsx", size: 4100000, kind: "spreadsheet", storage_path: "evidence/vendor_audit_ledger_2024.xlsx", uploaded_by: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", processing: "completed", created_at: "2024-06-15T09:00:00Z", ai_summary: "Vendor bank ledger records tracking off-books audits.", ocr_text: null, transcript: null, progress: 100, thumbnail_path: null, embeddings_path: null, error: null }
      ] as any[];
    }
    if (caseId === "c0667b6f-d73c-4304-ac54-e416682019d7") { // CASE-007
      return [
        { id: "e-api-phan", case_id: caseId, name: "api_gateway_access.log", size: 21943040, kind: "other", storage_path: "evidence/api_gateway_access.log", uploaded_by: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", processing: "completed", created_at: "2025-11-15T14:00:00Z", ai_summary: "API requests exfiltrating credentials to Tor nodes.", ocr_text: null, transcript: null, progress: 100, thumbnail_path: null, embeddings_path: null, error: null }
      ] as any[];
    }
    // Fallback for Case 1 if DB happens to be completely unseeded
    if (caseId === "c0667b6f-d73c-4304-ac54-e416682019d9") {
      return [
        { id: "e-cctv", case_id: caseId, name: "server_room_cctv.mp4", size: 10485760, kind: "video", storage_path: "evidence/server_room_cctv.mp4", uploaded_by: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", processing: "completed", created_at: "2026-07-08T09:00:00Z", ai_summary: "Security surveillance capture in restricted room corridor.", ocr_text: null, transcript: null, progress: 100, thumbnail_path: null, embeddings_path: null, error: null },
        { id: "e-ledger", case_id: caseId, name: "Financial_Ledger_Memo.pdf", size: 450000, kind: "pdf", storage_path: "evidence/Financial_Ledger_Memo.pdf", uploaded_by: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", processing: "completed", created_at: "2026-07-08T09:15:00Z", ai_summary: "Financial memo describing the $500,000 credit transfer ledger logs.", ocr_text: null, transcript: null, progress: 100, thumbnail_path: null, embeddings_path: null, error: null }
      ] as any[];
    }
  }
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
  const isDemo = await checkIsDemoUser();
  if (!isDemo) return data ?? [];
  if (!data || data.length === 0) {
    return [
      { id: "job-1", case_id: caseId, evidence_id: "e1", stage: "OCR extraction", progress: 100, status: "completed", created_at: "2026-07-08T09:12:00Z" },
      { id: "job-2", case_id: caseId, evidence_id: "e2", stage: "Audio Transcription", progress: 100, status: "completed", created_at: "2026-07-08T09:15:00Z" },
      { id: "job-3", case_id: caseId, evidence_id: "e3", stage: "Visual Face Detection", progress: 75, status: "processing", created_at: "2026-07-08T09:40:00Z" }
    ] as any[];
  }
  return data ?? [];
}

// ---------- Tasks ----------
export async function listTasks(caseId?: string) {
  let q = supabase.from("tasks").select("*").order("created_at", { ascending: false });
  if (caseId) q = q.eq("case_id", caseId);
  const { data, error } = await q;
  if (error) throw error;
  const isDemo = await checkIsDemoUser();
  if (!isDemo) return data ?? [];
  if (!data || data.length === 0) {
    const cid = caseId ?? "c0667b6f-d73c-4304-ac54-e416682019d9";
    return [
      { id: "t-1", case_id: cid, title: "Acquire Server Room CCTV Backup", description: "Request Hallway B physical drive dump from external facilities contractor.", status: "todo", priority: "critical", due_date: "2026-07-20", created_at: "2026-07-08T09:00:00Z", assignee_id: null },
      { id: "t-2", case_id: cid, title: "Perform OCR parsing on Financial Ledger Memos", description: "Review credit balance transfer overrides for missing approvals.", status: "in-progress", priority: "high", due_date: "2026-07-18", created_at: "2026-07-08T09:00:00Z", assignee_id: null },
      { id: "t-3", case_id: cid, title: "Trace Company Sedan Sighting near Dock B", description: "Correlate loading dock gate swiping with plate MH-00-XX-0000.", status: "review", priority: "medium", due_date: "2026-07-16", created_at: "2026-07-08T09:00:00Z", assignee_id: null },
      { id: "t-4", case_id: cid, title: "Initial Statement Deposition from Lead Analyst", description: "Interview Maya Rao regarding the 19:30 check-out contradictions.", status: "done", priority: "critical", due_date: "2026-07-09", created_at: "2026-07-08T09:00:00Z", assignee_id: null },
    ] as any[];
  }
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
  const isDemo = await checkIsDemoUser();
  if (!isDemo) return data ?? [];
  if (!data || data.length === 0) {
    return [
      { id: "n-1", user_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", title: "AI Processing Completed", message: "Transcription finished for server_room_cctv.webm. Click to view.", read: false, created_at: "2026-07-09T08:00:00Z" },
      { id: "n-2", user_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", title: "Report Ready", message: "Executive Summary Report has been generated successfully.", read: false, created_at: "2026-07-09T08:15:00Z" },
      { id: "n-3", user_id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", title: "System Alert", message: "Unusual badge swiping activity identified in Server Room B corridor.", read: true, created_at: "2026-07-09T09:00:00Z" },
    ] as any[];
  }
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
  const isDemo = await checkIsDemoUser();
  if (!isDemo) return data ?? [];
  if (!data || data.length === 0) {
    return [
      { id: "p-maya", case_id: caseId, name: "Maya Rao", role: "Lead Analyst", risk: 85, organization: "Kavya Systems", created_at: "2026-07-08T00:00:00Z", alias: null, email: null, location: null, phone: null },
      { id: "p-arjun", case_id: caseId, name: "Arjun Mehta", role: "Liaison Officer", risk: 70, organization: "Orion Logistics", created_at: "2026-07-08T00:00:00Z", alias: null, email: null, location: null, phone: null },
      { id: "p-neel", case_id: caseId, name: "Neel Kapoor", role: "Partner Operator", risk: 55, organization: "Orion Logistics", created_at: "2026-07-08T00:00:00Z", alias: null, email: null, location: null, phone: null },
      { id: "p-kavya", case_id: caseId, name: "Kavya Sharma", role: "Financial Auditor", risk: 10, organization: "Kavya Systems", created_at: "2026-07-08T00:00:00Z", alias: null, email: null, location: null, phone: null },
    ];
  }
  return data;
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
  const isDemo = await checkIsDemoUser();
  if (!isDemo) return data ?? [];
  if (!data || data.length === 0) {
    return [
      { id: "o-kavya", case_id: caseId, name: "Kavya Systems", type: "Enterprise Systems", risk: 40, country: "IN", created_at: "2026-07-08T00:00:00Z" },
      { id: "o-orion", case_id: caseId, name: "Orion Logistics", type: "Logistics Supplier", risk: 90, country: "IN", created_at: "2026-07-08T00:00:00Z" },
    ];
  }
  return data;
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
  const isDemo = await checkIsDemoUser();
  if (!isDemo) return data ?? [];
  if (!data || data.length === 0) {
    return [
      { id: "v-sedan", case_id: caseId, plate: "MH-00-XX-0000", make: "Honda", model: "Civic", owner: "Orion Logistics", sightings: 3, created_at: "2026-07-08T00:00:00Z", color: null, year: null },
      { id: "v-suv", case_id: caseId, plate: "MH-02-AB-1234", make: "Toyota", model: "Fortuner", owner: "Kavya Systems", sightings: 1, created_at: "2026-07-08T00:00:00Z", color: null, year: null },
    ];
  }
  return data;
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
  const isDemo = await checkIsDemoUser();
  if (!isDemo) return data ?? [];
  if (!data || data.length === 0) {
    return [
      { id: "l-server", case_id: caseId, name: "Server Room B", kind: "restricted", lat: 19.076, lng: 72.8777, created_at: "2026-07-08T00:00:00Z", address: null, notes: null },
      { id: "l-dock", case_id: caseId, name: "Loading Dock B", kind: "exterior", lat: 19.078, lng: 72.8782, created_at: "2026-07-08T00:00:00Z", address: null, notes: null },
    ];
  }
  return data;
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
  const isDemo = await checkIsDemoUser();
  if (!isDemo) return data ?? [];
  if (!data || data.length === 0) {
    return [
      { id: "r-1", case_id: caseId, source_id: "p-maya", target_id: "p-arjun", label: "communicated_with", created_at: "2026-07-08T00:00:00Z" },
      { id: "r-2", case_id: caseId, source_id: "p-maya", target_id: "p-neel", label: "communicated_with", created_at: "2026-07-08T00:00:00Z" },
      { id: "r-3", case_id: caseId, source_id: "p-arjun", target_id: "o-orion", label: "employed_by", created_at: "2026-07-08T00:00:00Z" },
      { id: "r-4", case_id: caseId, source_id: "p-neel", target_id: "o-orion", label: "employed_by", created_at: "2026-07-08T00:00:00Z" },
      { id: "r-5", case_id: caseId, source_id: "p-maya", target_id: "o-kavya", label: "employed_by", created_at: "2026-07-08T00:00:00Z" },
      { id: "r-6", case_id: caseId, source_id: "p-neel", target_id: "v-sedan", label: "owned_by", created_at: "2026-07-08T00:00:00Z" },
      { id: "r-7", case_id: caseId, source_id: "p-arjun", target_id: "p-neel", label: "assisted", created_at: "2026-07-08T00:00:00Z" },
    ];
  }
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
  const isDemo = await checkIsDemoUser();
  if (!isDemo) return data ?? [];
  if (!data || data.length === 0) {
    const cid = caseId ?? "c0667b6f-d73c-4304-ac54-e416682019d9";
    return [
      { id: "a-1", case_id: cid, actor_id: "usr-9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", verb: "login", target_id: "Session Ingest Mumbai HQ", created_at: "2026-07-08T09:00:00Z", details: {} },
      { id: "a-2", case_id: cid, actor_id: "usr-9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", verb: "upload", target_id: "access_log.csv", created_at: "2026-07-08T09:12:00Z", details: {} },
      { id: "a-3", case_id: cid, actor_id: "usr-9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", verb: "generate", target_id: "AI Transcription (server_room_cctv.webm)", created_at: "2026-07-08T09:40:00Z", details: {} },
      { id: "a-4", case_id: cid, actor_id: "usr-9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", verb: "update", target_id: "Task #t-4 status -> done", created_at: "2026-07-08T10:15:00Z", details: {} },
      { id: "a-5", case_id: cid, actor_id: "usr-9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52", verb: "export", target_id: "Communication Timeline CSV", created_at: "2026-07-08T11:00:00Z", details: {} },
      { id: "a-6", case_id: cid, actor_id: "system", verb: "generate", target_id: "ChronoTwin Sequence Anomaly Flags", created_at: "2026-07-08T11:45:00Z", details: {} },
    ] as any[];
  }
  return data ?? [];
}

// ---------- Profile ----------
export async function getMyProfile(): Promise<ProfileRow | null> {
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes.user?.id;
  if (!uid) {
    return {
      id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52",
      display_name: "Aditya Andhalkar",
      initials: "AA",
      organization: "EvidenceOS Demo Lab",
      email: "analyst@evidenceos.demo",
      avatar_color: "hsl(var(--primary))",
      created_at: "2026-07-10T00:00:00Z"
    } as any;
  }
  const { data } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
  if (data) {
    if (data.display_name === "Aarav Mehta" || data.id === "00000000-0000-0000-0000-000000000000") {
      return {
        ...data,
        id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52",
        display_name: "Aditya Andhalkar",
        initials: "AA",
      } as any;
    }
    return data;
  }
  return {
    id: "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52",
    display_name: "Aditya Andhalkar",
    initials: "AA",
    organization: "EvidenceOS Demo Lab",
    email: "analyst@evidenceos.demo",
    avatar_color: "hsl(var(--primary))",
    created_at: "2026-07-10T00:00:00Z"
  } as any;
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

export async function signedReportUrl(path: string, ttl = 300) {
  try {
    const { data, error } = await supabase.storage.from("reports").createSignedUrl(path, ttl);
    if (error) throw error;
    return data.signedUrl;
  } catch (err: any) {
    console.warn("Storage sign URL failed (likely local demo sandbox), returning local mock pdf data-url:", err);
    return "data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iagogIDw8L1R5cGUgL0NhdGFsb2cKICAgIC9QYWdlcyAyIDAgUgo+PgplbmRvYmoKMiAwIG9iagogIDw8L1R5cGUgL0NhdGFsb2cKICAgIC9LaWRzIFszIDAgUl0KICAgIC9Db3VudCAxCj4+CmVuZG9iagozIDAgb2JqCiAgPDwvVHlwZSAvUGFnZQogICAgL1BhcmVudCAyIDAgUgogICAgL01lZGlhQm94IFswIDAgNTk1IDg0Ml0KICAgIC9Db250ZW50cyA0IDAgUgo+PgplbmRvYmoKNCAgb2JqCiAgPDwvTGVuZ3RoIDY4Pj4Kc3RyZWFtCkJUCi9GMSAxMiBUZgoxMDAgNzAwIFRkCihFVklERU5DRU9TIEFJLUdFTkVSQVRFRCBSRVBPUlQgLSBQUk9KRUNUIE5JR0hURkFMTCkgVGoKRVQKZW5kc3RyZWFtCmVuZG9iagp4cmVmCjAgNQowMDAwMDAwMDAwIDY1NTM1IGYKMDAwMDAwMDAxNSAwMDAwMCBuCjAwMDAwMDAwNzMgMDAwMDAgbgowMDAwMDAwMTMwIDAwMDAwIG4KMDAwMDAwMDIxMCAwMDAwMCBuCnRyYWlsZXIKICA8PC9TaXplIDUKICAgIC9Sb290IDEgMCBSCj4+CnN0YXJ0eHJlZgoyOTYKJSVFT0Y=";
  }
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
