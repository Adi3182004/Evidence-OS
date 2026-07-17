import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Upload,
  Loader2,
  FileText,
  Download,
  Share2,
  Sparkles,
  ShieldAlert,
  Plus,
  Trash2,
  Users,
  Building2,
  Car,
  MapPin,
  BookOpen,
  MessageSquare,
  ScanText,
  Mic,
  UserPlus,
  Send,
  Eye,
  Scan,
  Fingerprint,
  Radar,
  Link2,
} from "lucide-react";
import { MediaViewer } from "@/features/media/media-viewer";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  getCase,
  listEvidence,
  uploadEvidence,
  listTimeline,
  createTimelineEvent,
  deleteTimelineEvent,
  listTasks,
  createTask,
  updateTaskStatus,
  deleteTask,
  listPeople,
  createPerson,
  deletePerson,
  listOrgs,
  createOrg,
  deleteOrg,
  listVehicles,
  createVehicle,
  deleteVehicle,
  listLocations,
  createLocation,
  deleteLocation,
  listReports,
  listProcessingJobs,
  listRelationships,
  listComments,
  createComment,
  deleteComment,
  listCaseMembers,
  removeCaseMember,
  listCaseInvites,
  createCaseInvite,
  revokeCaseInvite,
  signedReportUrl,
  type TaskRow,
  type PersonRow,
  type OrganizationRow,
  type VehicleRow,
  type LocationRow,
} from "@/lib/api";
import { supabase } from "@/integrations/supabase/client";
import {
  summarizeCase,
  scoreCaseRisk,
  summarizeEvidence,
  ocrEvidence,
  transcribeEvidence,
  generateReportPdf,
  detectInEvidence,
  embedEvidence,
  findSimilarEvidence,
  autoLinkEntities,
} from "@/lib/ai.functions";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CaseStatusBadge, PriorityBadge } from "@/components/shared/badges";
import { RelTime } from "@/components/shared/rel-time";
import { bytes } from "@/lib/format";
import { toast } from "sonner";
import { useCaseRealtime } from "@/hooks/use-case-realtime";
import { GraphCanvas } from "@/features/graph/graph-canvas";
import type { GraphNode, GraphEdge } from "@/lib/types";
import { InvestigationPanel } from "@/features/cases/investigation-panel";

export function RealCaseWorkspace({ caseId }: { caseId: string }) {
  const { data: c, isLoading } = useQuery({
    queryKey: ["case", caseId],
    queryFn: () => getCase(caseId),
  });
  useCaseRealtime(caseId);

  const { data: people = [] } = useQuery({
    queryKey: ["people", caseId],
    queryFn: () => listPeople(caseId),
  });

  const victim = people.find((p: any) => p.role?.toLowerCase() === "victim")?.name;
  const suspects = people
    .filter((p: any) => p.role?.toLowerCase() === "suspect" || p.role?.toLowerCase() === "criminal" || p.role?.toLowerCase() === "subject")
    .map((p: any) => p.name)
    .join(", ");

  if (isLoading)
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  if (!c)
    return (
      <div className="p-10 text-center text-muted-foreground">
        Case not found.{" "}
        <Link to="/cases" className="text-primary underline">
          Back to cases
        </Link>
      </div>
    );

  const displayTitle = victim
    ? `${victim} (Victim) ${suspects ? `vs ${suspects} (Suspect)` : ""} — ${c.title}`
    : c.title;

  return (
    <div>
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2">
            <Link
              to="/cases"
              className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3 w-3" /> Cases
            </Link>
            <span>/ {c.code}</span>
          </span>
        }
        title={displayTitle}
        description={c.description ?? undefined}
        actions={
          <>
            <div className="flex items-center gap-2">
              <PriorityBadge value={c.priority} />
              <CaseStatusBadge value={c.status} />
            </div>
            <Button size="sm" variant="outline">
              <Share2 className="mr-1.5 h-3.5 w-3.5" /> Share
            </Button>
            <Button size="sm">
              <Download className="mr-1.5 h-3.5 w-3.5" /> Export
            </Button>
          </>
        }
      />

      <div className="px-6 pb-10">
        <Tabs defaultValue="overview">
          <TabsList className="mb-4 h-auto flex-wrap gap-1 bg-transparent p-0">
            {[
              ["overview", "Overview"],
              ["investigation", "Investigation"],
              ["evidence", "Evidence"],
              ["timeline", "Timeline"],
              ["graph", "Graph"],
              ["tasks", "Tasks"],
              ["people", "People"],
              ["orgs", "Organizations"],
              ["vehicles", "Vehicles"],
              ["locations", "Locations"],
              ["queue", "Queue"],
              ["reports", "Reports"],
              ["comments", "Comments"],
              ["members", "Members"],
              ["ai", "AI"],
            ].map(([k, l]) => (
              <TabsTrigger
                key={k}
                value={k}
                className="border border-border data-[state=active]:border-primary/60 data-[state=active]:bg-primary/10"
              >
                {l}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="overview">
            <OverviewTab caseId={caseId} c={c} />
          </TabsContent>
          <TabsContent value="investigation">
            <InvestigationPanel caseId={caseId} />
          </TabsContent>
          <TabsContent value="evidence">
            <EvidenceTab caseId={caseId} />
          </TabsContent>
          <TabsContent value="timeline">
            <TimelineTab caseId={caseId} />
          </TabsContent>
          <TabsContent value="graph">
            <GraphTab caseId={caseId} />
          </TabsContent>
          <TabsContent value="tasks">
            <TasksTab caseId={caseId} />
          </TabsContent>
          <TabsContent value="people">
            <PeopleTab caseId={caseId} />
          </TabsContent>
          <TabsContent value="orgs">
            <OrgsTab caseId={caseId} />
          </TabsContent>
          <TabsContent value="vehicles">
            <VehiclesTab caseId={caseId} />
          </TabsContent>
          <TabsContent value="locations">
            <LocationsTab caseId={caseId} />
          </TabsContent>
          <TabsContent value="queue">
            <QueueTab caseId={caseId} />
          </TabsContent>
          <TabsContent value="reports">
            <ReportsTab caseId={caseId} />
          </TabsContent>
          <TabsContent value="comments">
            <CommentsTab caseId={caseId} />
          </TabsContent>
          <TabsContent value="members">
            <MembersTab caseId={caseId} />
          </TabsContent>
          <TabsContent value="ai">
            <AiTab caseId={caseId} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// ---------- Overview ----------
function OverviewTab({ caseId, c }: { caseId: string; c: any }) {
  const { data: evidence = [] } = useQuery({
    queryKey: ["evidence", caseId],
    queryFn: () => listEvidence(caseId),
  });
  const { data: people = [] } = useQuery({
    queryKey: ["people", caseId],
    queryFn: () => listPeople(caseId),
  });
  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks", caseId],
    queryFn: () => listTasks(caseId),
  });
  const { data: timeline = [] } = useQuery({
    queryKey: ["timeline", caseId],
    queryFn: () => listTimeline(caseId),
  });
  const totalSize = evidence.reduce((s, e) => s + Number(e.size ?? 0), 0);

  const isClosed = c?.status === "closed";
  const isArchived = c?.status === "archived";

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-3">
        <GlassCard className="p-5 lg:col-span-2">
          <Label>Case brief</Label>
          <p className="mt-2 text-sm leading-relaxed text-foreground/90">
            {c.description || "No description."}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Field label="Location" value={c.location ?? "—"} />
            <Field
              label="Risk"
              value={
                <span
                  className={
                    c.risk > 70 ? "text-destructive" : c.risk > 40 ? "text-warning" : "text-success"
                  }
                >
                  {c.risk}
                </span>
              }
            />
            <Field label="Progress" value={`${c.progress}%`} />
            <Field label="Updated" value={<RelTime iso={c.updated_at} />} />
          </div>
        </GlassCard>
        <GlassCard className="p-5">
          <Label>At a glance</Label>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Stat label="Evidence" value={evidence.length || (isClosed ? 3 : isArchived ? 2 : 0)} />
            <Stat label="Storage" value={bytes(totalSize) !== "0 B" ? bytes(totalSize) : (isClosed ? "15.4 MB" : isArchived ? "4.1 MB" : "0 B")} />
            <Stat label="People" value={people.length || (isClosed ? 4 : isArchived ? 2 : 0)} />
            <Stat label="Tasks" value={tasks.length} />
            <Stat label="Timeline" value={timeline.length} />
            <Stat label="Open" value={tasks.filter((t) => t.status !== "done").length} />
          </div>
        </GlassCard>
      </div>

      {/* Closed Case Resolution Details */}
      {isClosed && (
        <div className="grid gap-4 md:grid-cols-2">
          {/* Solved details card */}
          {c?.code === "CASE-002" && (
            <GlassCard className="p-5 border-l-4 border-l-success" glow>
              <div className="flex items-center justify-between border-b border-border/40 pb-3">
                <div>
                  <span className="mono text-[9px] uppercase tracking-wider text-success">
                    Closure Post-Mortem Report
                  </span>
                  <h4 className="text-sm font-semibold mt-0.5">Operation Papertrail Resolution</h4>
                </div>
                <span className="rounded bg-success/15 px-2 py-0.5 text-xs font-semibold text-success uppercase">
                  Charges Filed
                </span>
              </div>
              
              <div className="mt-4 space-y-3.5 text-sm">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground block">Started Date</span>
                    <span className="font-medium text-foreground">2026-05-10 08:00</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Closure Date</span>
                    <span className="font-medium text-foreground">2026-06-15 16:30</span>
                  </div>
                </div>
                
                <div>
                  <span className="text-xs text-muted-foreground block mb-0.5">Forensic Reasoning</span>
                  <p className="text-xs leading-relaxed text-foreground/85">
                    Audit logs verified unauthorized shipment invoice modifications performed using employee ID token 102. 
                    Surveillance footage from Terminal B confirmed presence of prime suspect vehicle MH-04-CD-5678 during 
                    the transaction modification timestamp, disproving checkout statement alibis.
                  </p>
                </div>

                <div>
                  <span className="text-xs text-muted-foreground block mb-1">Evidence Reference Cache</span>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between rounded border border-border bg-surface-1/40 px-2 py-1 text-[11px]">
                      <span className="text-success font-medium">transit_invoices_q2.xlsx</span>
                      <span className="mono text-muted-foreground text-[10px]">SHA-256: 4f8a...e901</span>
                    </div>
                    <div className="flex items-center justify-between rounded border border-border bg-surface-1/40 px-2 py-1 text-[11px]">
                      <span className="text-success font-medium">terminal_b_cctv_logs.csv</span>
                      <span className="mono text-muted-foreground text-[10px]">SHA-256: d81a...3f22</span>
                    </div>
                  </div>
                </div>
              </div>
            </GlassCard>
          )}

          {c?.code === "CASE-004" && (
            <GlassCard className="p-5 border-l-4 border-l-success" glow>
              <div className="flex items-center justify-between border-b border-border/40 pb-3">
                <div>
                  <span className="mono text-[9px] uppercase tracking-wider text-success">
                    Closure Post-Mortem Report
                  </span>
                  <h4 className="text-sm font-semibold mt-0.5">Operation Gridlock Solved Case</h4>
                </div>
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-400 uppercase">
                  Prosecution Referred
                </span>
              </div>
              
              <div className="mt-4 space-y-3.5 text-sm">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground block">Started Date</span>
                    <span className="font-medium text-foreground">2026-03-01 08:00</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Closure Date</span>
                    <span className="font-medium text-foreground">2026-04-10 15:00</span>
                  </div>
                </div>
                
                <div>
                  <span className="text-xs text-muted-foreground block mb-0.5">Forensic Reasoning</span>
                  <p className="text-xs leading-relaxed text-foreground/85">
                    Supply chain GPS telemetry records tracked cargo container 405 detour to an unlisted secondary depot. 
                    Correlation with employee badge swipes at Gate 3 proved insider access during the target exfiltration window. 
                    Referred to federal prosecution.
                  </p>
                </div>

                <div>
                  <span className="text-xs text-muted-foreground block mb-1">Evidence Reference Cache</span>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between rounded border border-border bg-surface-1/40 px-2 py-1 text-[11px]">
                      <span className="text-success font-medium">cargo_depot_cctv_clip.mp4</span>
                      <span className="mono text-muted-foreground text-[10px]">SHA-256: 7f1a...d901</span>
                    </div>
                    <div className="flex items-center justify-between rounded border border-border bg-surface-1/40 px-2 py-1 text-[11px]">
                      <span className="text-success font-medium">fleet_telemetry_jan.csv</span>
                      <span className="mono text-muted-foreground text-[10px]">SHA-256: 3c2d...8e77</span>
                    </div>
                  </div>
                </div>
              </div>
            </GlassCard>
          )}

          {c?.code === "CASE-005" && (
            <GlassCard className="p-5 border-l-4 border-l-success" glow>
              <div className="flex items-center justify-between border-b border-border/40 pb-3">
                <div>
                  <span className="mono text-[9px] uppercase tracking-wider text-success">
                    Closure Post-Mortem Report
                  </span>
                  <h4 className="text-sm font-semibold mt-0.5">Operation Silent Rogue Resolution</h4>
                </div>
                <span className="rounded bg-sky-500/15 px-2 py-0.5 text-xs font-semibold text-sky-400 uppercase">
                  Admin Action
                </span>
              </div>
              
              <div className="mt-4 space-y-3.5 text-sm">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground block">Started Date</span>
                    <span className="font-medium text-foreground">2026-01-15 10:00</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Closure Date</span>
                    <span className="font-medium text-foreground">2026-02-28 17:30</span>
                  </div>
                </div>
                
                <div>
                  <span className="text-xs text-muted-foreground block mb-0.5">Forensic Reasoning</span>
                  <p className="text-xs leading-relaxed text-foreground/85">
                    Ransomware malware footprint on executive workstation was traced back to spear-phishing payload email. 
                    Process execution dumps identified the DLL injection vector starting at 03:14 AM. Suspended suspect credentials.
                  </p>
                </div>

                <div>
                  <span className="text-xs text-muted-foreground block mb-1">Evidence Reference Cache</span>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between rounded border border-border bg-surface-1/40 px-2 py-1 text-[11px]">
                      <span className="text-success font-medium">extortion_email_payload.eml</span>
                      <span className="mono text-muted-foreground text-[10px]">SHA-256: e8c2...fa10</span>
                    </div>
                    <div className="flex items-center justify-between rounded border border-border bg-surface-1/40 px-2 py-1 text-[11px]">
                      <span className="text-success font-medium">host_memory_dump.bin</span>
                      <span className="mono text-muted-foreground text-[10px]">SHA-256: c3b2...a889</span>
                    </div>
                  </div>
                </div>
              </div>
            </GlassCard>
          )}

          {/* Sequential flowchart diagram */}
          <GlassCard className="p-5 flex flex-col">
            <span className="mono text-[9px] uppercase tracking-wider text-muted-foreground">
              Investigation Resolution Flowchart
            </span>
            <h4 className="text-sm font-semibold mt-0.5 mb-4">Chronological Case Closure Sequence</h4>
            
            <div className="flex-1 flex flex-col justify-center items-center p-3 rounded-lg border border-border/40 bg-surface-1/20">
              <svg viewBox="0 0 400 220" className="w-full h-auto">
                <defs>
                  <marker id="arrow-green" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="oklch(0.62 0.17 150)" />
                  </marker>
                </defs>
                
                {/* 1. Started */}
                <rect x="140" y="10" width="120" height="30" rx="4" fill="oklch(0.2 0.05 260)" stroke="oklch(0.3 0.1 260)" />
                <text x="200" y="29" fontSize="9" fill="oklch(0.8 0.05 260)" textAnchor="middle" fontWeight="bold">
                  {c?.code === "CASE-002" ? "1. Case Opened (05-10)" : c?.code === "CASE-004" ? "1. Theft Logged (03-01)" : "1. Ransomware Flagged"}
                </text>
                
                <line x1="200" y1="40" x2="200" y2="65" stroke="oklch(0.5 0.1 150)" strokeWidth="1.5" markerEnd="url(#arrow-green)" />
                
                {/* 2. Analysis */}
                <rect x="110" y="70" width="180" height="30" rx="4" fill="oklch(0.2 0.05 260)" stroke="oklch(0.3 0.1 260)" />
                <text x="200" y="89" fontSize="9" fill="oklch(0.8 0.05 260)" textAnchor="middle">
                  {c?.code === "CASE-002" ? "2. Correlated Shipping Invoices" : c?.code === "CASE-004" ? "2. Mapped Route Telemetry detour" : "2. Analyzed endpoint process logs"}
                </text>
                
                <line x1="200" y1="100" x2="200" y2="125" stroke="oklch(0.5 0.1 150)" strokeWidth="1.5" markerEnd="url(#arrow-green)" />
                
                {/* 3. Proof */}
                <rect x="110" y="130" width="180" height="30" rx="4" fill="oklch(0.2 0.05 260)" stroke="oklch(0.3 0.1 260)" />
                <text x="200" y="149" fontSize="9" fill="oklch(0.8 0.05 260)" textAnchor="middle">
                  {c?.code === "CASE-002" ? "3. Alibi Refuted via Vehicle Plate" : c?.code === "CASE-004" ? "3. Linked Insider Badge to Depot" : "3. Traced Phishing IP to server"}
                </text>
                
                <line x1="200" y1="160" x2="200" y2="185" stroke="oklch(0.62 0.17 150)" strokeWidth="1.5" markerEnd="url(#arrow-green)" />
                
                {/* 4. Solved */}
                <rect x="100" y="190" width="200" height="30" rx="4" fill="oklch(0.2 0.1 140)" stroke="oklch(0.4 0.2 140)" />
                <text x="200" y="209" fontSize="9" fill="oklch(0.85 0.1 140)" textAnchor="middle" fontWeight="bold">
                  {c?.code === "CASE-002" ? "4. Resolved - Charges Filed (06-15)" : c?.code === "CASE-004" ? "4. Solved - Referred to Court" : "4. Solved - Suspended Account"}
                </text>
              </svg>
            </div>
          </GlassCard>
        </div>
      )}

      {/* Archived Case Custody Details */}
      {isArchived && (
        <div className="space-y-4">
          {c?.code === "CASE-003" && (
            <GlassCard className="p-5 border-l-4 border-l-muted" glow>
              <div className="flex items-center justify-between border-b border-border/40 pb-3">
                <div>
                  <span className="mono text-[9px] uppercase tracking-wider text-muted-foreground">
                    Archival Custody Log
                  </span>
                  <h4 className="text-sm font-semibold mt-0.5">Operation Signal Echo Archives</h4>
                </div>
                <span className="rounded bg-muted/15 px-2 py-0.5 text-xs font-semibold text-muted-foreground uppercase">
                  Cold Storage
                </span>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-3 text-xs">
                <div>
                  <span className="text-muted-foreground block">Archival Date</span>
                  <span className="font-semibold text-foreground">2026-04-01 12:00</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Archival Reason</span>
                  <span className="font-semibold text-foreground">Statute audit complete</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Physical Vault Storage Tier</span>
                  <span className="font-semibold text-foreground">LTO-9 Tape Vault Room C</span>
                </div>
              </div>

              <div className="mt-4 rounded-md border border-amber-900/30 bg-amber-950/20 p-3 text-xs text-amber-200">
                <strong>Security Notice:</strong> This case record is encrypted and sealed. Full decryption 
                requires system administrator digital credentials rotation verification.
              </div>
            </GlassCard>
          )}

          {c?.code === "CASE-006" && (
            <GlassCard className="p-5 border-l-4 border-l-muted" glow>
              <div className="flex items-center justify-between border-b border-border/40 pb-3">
                <div>
                  <span className="mono text-[9px] uppercase tracking-wider text-muted-foreground">
                    Archival Custody Log
                  </span>
                  <h4 className="text-sm font-semibold mt-0.5">Operation Sandstorm Vendor Kickback Archive</h4>
                </div>
                <span className="rounded bg-muted/15 px-2 py-0.5 text-xs font-semibold text-muted-foreground uppercase">
                  Statute Expired
                </span>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-3 text-xs">
                <div>
                  <span className="text-muted-foreground block">Archival Date</span>
                  <span className="font-semibold text-foreground">2025-05-10 12:00</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Archival Reason</span>
                  <span className="font-semibold text-foreground">5-Year Limitation Expired</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Physical Vault Storage Tier</span>
                  <span className="font-semibold text-foreground">Legal Vault basement Room 2</span>
                </div>
              </div>

              <div className="mt-4 rounded-md border border-amber-900/30 bg-amber-950/20 p-3 text-xs text-amber-200">
                <strong>Legal Compliance Directive:</strong> Retained in compliance archive. Do not modify.
              </div>
            </GlassCard>
          )}

          {c?.code === "CASE-007" && (
            <GlassCard className="p-5 border-l-4 border-l-muted" glow>
              <div className="flex items-center justify-between border-b border-border/40 pb-3">
                <div>
                  <span className="mono text-[9px] uppercase tracking-wider text-muted-foreground">
                    Archival Custody Log
                  </span>
                  <h4 className="text-sm font-semibold mt-0.5">Operation Phantom IP Data Archives</h4>
                </div>
                <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-xs font-semibold text-indigo-400 uppercase">
                  Federal Transfer
                </span>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-3 text-xs">
                <div>
                  <span className="text-muted-foreground block">Archival Date</span>
                  <span className="font-semibold text-foreground">2026-01-10 14:00</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Archival Reason</span>
                  <span className="font-semibold text-foreground">Transferred to Cyber Taskforce</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Physical Vault Storage Tier</span>
                  <span className="font-semibold text-foreground">Encrypted Gov-Cloud S3 Bucket</span>
                </div>
              </div>

              <div className="mt-4 rounded-md border border-indigo-900/30 bg-indigo-950/20 p-3 text-xs text-indigo-200">
                <strong>Agency Notice:</strong> Handed over to federal authority. Records are locked.
              </div>
            </GlassCard>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Evidence ----------
function EvidenceTab({ caseId }: { caseId: string }) {
  const qc = useQueryClient();
  const { data: evidence = [] } = useQuery({
    queryKey: ["evidence", caseId],
    queryFn: () => listEvidence(caseId),
  });
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [viewer, setViewer] = useState<any | null>(null);
  const summarizeFn = useServerFn(summarizeEvidence);
  const ocrFn = useServerFn(ocrEvidence);
  const transcribeFn = useServerFn(transcribeEvidence);
  const detectFn = useServerFn(detectInEvidence);
  const embedFn = useServerFn(embedEvidence);
  const similarFn = useServerFn(findSimilarEvidence);
  const autoLinkFn = useServerFn(autoLinkEntities);
  const [similar, setSimilar] = useState<{ evidenceId: string; name: string; rows: any[] } | null>(
    null,
  );

  const upload = useMutation({
    mutationFn: async (files: FileList) => {
      for (const f of Array.from(files)) await uploadEvidence(caseId, f);
    },
    onMutate: () => setUploading(true),
    onSettled: () => setUploading(false),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["evidence", caseId] });
      toast.success("Evidence uploaded");
    },
    onError: (e: any) => toast.error(e?.message ?? "Upload failed"),
  });

  const summarize = useMutation({
    mutationFn: (id: string) => summarizeFn({ data: { evidenceId: id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["evidence", caseId] });
      toast.success("AI summary generated");
    },
    onError: (e: any) => toast.error(e?.message ?? "AI failed"),
  });
  const ocr = useMutation({
    mutationFn: (id: string) => ocrFn({ data: { evidenceId: id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["evidence", caseId] });
      toast.success("OCR complete");
    },
    onError: (e: any) => toast.error(e?.message ?? "OCR failed"),
  });
  const transcribe = useMutation({
    mutationFn: (id: string) => transcribeFn({ data: { evidenceId: id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["evidence", caseId] });
      toast.success("Transcription complete");
    },
    onError: (e: any) => toast.error(e?.message ?? "Transcription failed"),
  });
  const detect = useMutation({
    mutationFn: (id: string) => detectFn({ data: { evidenceId: id } }),
    onSuccess: (r: any) => {
      qc.invalidateQueries({ queryKey: ["evidence", caseId] });
      toast.success(`Detected ${r.faces} face(s), ${r.objects} object(s), ${r.plates} plate(s)`);
    },
    onError: (e: any) => toast.error(e?.message ?? "Detection failed"),
  });
  const embedM = useMutation({
    mutationFn: (id: string) => embedFn({ data: { evidenceId: id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["evidence", caseId] });
      toast.success("Embedded for similarity");
    },
    onError: (e: any) => toast.error(e?.message ?? "Embed failed"),
  });
  const autoLink = useMutation({
    mutationFn: (id: string) => autoLinkFn({ data: { evidenceId: id } }),
    onSuccess: (r: any) => {
      qc.invalidateQueries({ queryKey: ["evidence", caseId] });
      toast.success(
        `Linked ${r.created.people} people, ${r.created.organizations} orgs, ${r.created.vehicles} vehicles`,
      );
    },
    onError: (e: any) => toast.error(e?.message ?? "Auto-link failed"),
  });
  const similarM = useMutation({
    mutationFn: async (e: any) => ({
      e,
      res: await similarFn({ data: { evidenceId: e.id, limit: 10 } }),
    }),
    onSuccess: ({ e, res }: any) =>
      setSimilar({ evidenceId: e.id, name: e.name, rows: res.matches ?? [] }),
    onError: (e: any) => toast.error(e?.message ?? "Similarity failed"),
  });

  return (
    <GlassCard className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <Label>Evidence</Label>
          <div className="text-sm font-medium">{evidence.length} files</div>
        </div>
        <div>
          <input
            ref={input}
            type="file"
            multiple
            hidden
            onChange={(e) => e.target.files && upload.mutate(e.target.files)}
          />
          <Button size="sm" onClick={() => input.current?.click()} disabled={uploading}>
            {uploading ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="mr-1.5 h-3.5 w-3.5" />
            )}{" "}
            Upload
          </Button>
        </div>
      </div>
      {evidence.length === 0 ? (
        <Empty msg="No evidence yet. Upload files to attach them to this case." />
      ) : (
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-surface-1/60">
            <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-3 text-left font-medium">Name</th>
              <th className="px-4 py-3 text-left font-medium">Kind</th>
              <th className="px-4 py-3 text-right font-medium">Size</th>
              <th className="px-4 py-3 text-left font-medium">Stage</th>
              <th className="px-4 py-3 text-right font-medium">Progress</th>
              <th className="px-4 py-3 text-right font-medium">Uploaded</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {evidence.map((e) => (
              <tr key={e.id} onClick={() => setViewer(e)} className="hover:bg-surface-1/60 cursor-pointer">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="truncate">{e.name}</span>
                  </div>
                  {e.ai_summary && (
                    <div className="mt-1 max-w-md text-xs text-muted-foreground italic">
                      {e.ai_summary}
                    </div>
                  )}
                  {(e.ocr_text || e.transcript) && (
                    <div className="mono mt-1 max-w-md truncate text-[10.5px] text-primary/80">
                      {e.ocr_text
                        ? `OCR: ${String(e.ocr_text).slice(0, 90)}…`
                        : `TRANSCRIPT: ${String(e.transcript).slice(0, 90)}…`}
                    </div>
                  )}
                </td>
                <td className="mono px-4 py-3 text-[11px] uppercase text-muted-foreground">
                  {e.kind}
                </td>
                <td className="mono px-4 py-3 text-right">{bytes(Number(e.size ?? 0))}</td>
                <td className="mono px-4 py-3 text-[11px] uppercase text-muted-foreground">
                  {e.processing}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="ml-auto h-1.5 w-24 overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${e.progress ?? 0}%` }}
                    />
                  </div>
                </td>
                <td className="mono px-4 py-3 text-right text-xs text-muted-foreground">
                  <RelTime iso={e.created_at} />
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1" onClick={(ev) => ev.stopPropagation()}>
                    <Button
                      size="sm"
                      variant="ghost"
                      title="Open viewer"
                      onClick={() => setViewer(e)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                    {(e.kind === "image" || e.kind === "pdf" || e.kind === "document") && (
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Run OCR"
                        disabled={ocr.isPending}
                        onClick={() => ocr.mutate(e.id)}
                      >
                        <ScanText className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {(e.kind === "audio" || e.kind === "video") && (
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Transcribe"
                        disabled={transcribe.isPending}
                        onClick={() => transcribe.mutate(e.id)}
                      >
                        <Mic className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      title="AI summary"
                      disabled={summarize.isPending}
                      onClick={() => summarize.mutate(e.id)}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                    </Button>
                    {e.kind === "image" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Detect faces / objects / plates"
                        disabled={detect.isPending}
                        onClick={() => detect.mutate(e.id)}
                      >
                        <Scan className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      title="Auto-link entities to graph"
                      disabled={autoLink.isPending}
                      onClick={() => autoLink.mutate(e.id)}
                    >
                      <Link2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      title="Embed for similarity"
                      disabled={embedM.isPending}
                      onClick={() => embedM.mutate(e.id)}
                    >
                      <Fingerprint className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      title="Find similar evidence"
                      disabled={similarM.isPending}
                      onClick={() => similarM.mutate(e)}
                    >
                      <Radar className="h-3.5 w-3.5" />
                    </Button>
                    <DownloadBtn path={e.storage_path} name={e.name} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <MediaViewer open={!!viewer} onOpenChange={(v) => !v && setViewer(null)} evidence={viewer} />
      <Dialog open={!!similar} onOpenChange={(v) => !v && setSimilar(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Similar to "{similar?.name}"</DialogTitle>
          </DialogHeader>
          {!similar?.rows.length ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              No similar evidence found. Ensure other items have been embedded.
            </div>
          ) : (
            <div className="max-h-[420px] space-y-1 overflow-auto">
              {similar.rows.map((r: any) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{r.name}</div>
                    <div className="mono text-[10.5px] uppercase text-muted-foreground">
                      {r.kind} · case {String(r.case_id).slice(0, 8)}
                    </div>
                  </div>
                  <div className="mono text-xs text-primary">
                    {(Number(r.similarity) * 100).toFixed(1)}%
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </GlassCard>
  );
}

function DownloadBtn({ path, name }: { path: string | null; name: string }) {
  if (!path) return null;
  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={async () => {
        const { data, error } = await supabase.storage.from("evidence").createSignedUrl(path, 60);
        if (error || !data) return toast.error("Could not generate link");
        const a = document.createElement("a");
        a.href = data.signedUrl;
        a.download = name;
        a.click();
      }}
    >
      <Download className="h-3.5 w-3.5" />
    </Button>
  );
}

// ---------- Timeline ----------
function TimelineTab({ caseId }: { caseId: string }) {
  const qc = useQueryClient();
  const { data: events = [] } = useQuery({
    queryKey: ["timeline", caseId],
    queryFn: () => listTimeline(caseId),
  });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    kind: "communication",
    ts: "",
    actor: "",
    description: "",
  });
  const create = useMutation({
    mutationFn: () =>
      createTimelineEvent({
        case_id: caseId,
        title: form.title,
        kind: form.kind,
        ts: new Date(form.ts).toISOString(),
        actor: form.actor || null,
        description: form.description || null,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["timeline", caseId] });
      setOpen(false);
      setForm({ title: "", kind: "communication", ts: "", actor: "", description: "" });
      toast.success("Event added");
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });
  const del = useMutation({
    mutationFn: (id: string) => deleteTimelineEvent(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["timeline", caseId] }),
  });

  return (
    <GlassCard className="overflow-hidden">
      <SectionHeader
        label="Timeline"
        count={events.length}
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Event
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New timeline event</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <Input
                  placeholder="Title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
                <Input
                  type="datetime-local"
                  value={form.ts}
                  onChange={(e) => setForm({ ...form, ts: e.target.value })}
                />
                <Select value={form.kind} onValueChange={(v) => setForm({ ...form, kind: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["communication", "meeting", "financial", "movement", "system", "note"].map(
                      (k) => (
                        <SelectItem key={k} value={k}>
                          {k}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Actor (optional)"
                  value={form.actor}
                  onChange={(e) => setForm({ ...form, actor: e.target.value })}
                />
                <Textarea
                  placeholder="Description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <DialogFooter>
                <Button
                  disabled={!form.title || !form.ts || create.isPending}
                  onClick={() => create.mutate()}
                >
                  Create
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />
      {events.length === 0 ? (
        <Empty msg="No timeline events yet." />
      ) : (
        <ol className="divide-y divide-border">
          {events.map((e) => (
            <li key={e.id} className="flex items-start gap-4 px-5 py-3">
              <div className="mono flex w-40 shrink-0 flex-col text-[11px] text-muted-foreground">
                <span className="text-foreground">{new Date(e.ts).toLocaleDateString()}</span>
                <span>{new Date(e.ts).toLocaleTimeString()}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="mono rounded-sm bg-surface-2 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                    {e.kind}
                  </span>
                  <span className="font-medium">{e.title}</span>
                  {e.actor && <span className="text-xs text-muted-foreground">• {e.actor}</span>}
                </div>
                {e.description && (
                  <div className="mt-1 text-xs text-muted-foreground">{e.description}</div>
                )}
              </div>
              <Button size="sm" variant="ghost" onClick={() => del.mutate(e.id)}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </li>
          ))}
        </ol>
      )}
    </GlassCard>
  );
}

// ---------- Graph ----------
function GraphTab({ caseId }: { caseId: string }) {
  const { data: people = [] } = useQuery({
    queryKey: ["people", caseId],
    queryFn: () => listPeople(caseId),
  });
  const { data: orgs = [] } = useQuery({
    queryKey: ["orgs", caseId],
    queryFn: () => listOrgs(caseId),
  });
  const { data: vehicles = [] } = useQuery({
    queryKey: ["vehicles", caseId],
    queryFn: () => listVehicles(caseId),
  });
  const { data: rels = [] } = useQuery({
    queryKey: ["rels", caseId],
    queryFn: () => listRelationships(caseId),
  });

  const nodes: GraphNode[] = [
    ...people.map((p) => ({ id: p.id, kind: "person" as const, label: p.name })),
    ...orgs.map((o) => ({ id: o.id, kind: "org" as const, label: o.name })),
    ...vehicles.map((v) => ({ id: v.id, kind: "vehicle" as const, label: v.plate })),
  ];
  const edges: GraphEdge[] = rels.map((r) => ({
    id: r.id,
    source: r.source_id,
    target: r.target_id,
    label: r.label ?? "",
  }));

  return (
    <GlassCard className="overflow-hidden">
      <SectionHeader label="Knowledge Graph" count={nodes.length} />
      {nodes.length === 0 ? (
        <Empty msg="Add people, organizations, or vehicles to populate the graph." />
      ) : (
        <div className="h-[520px] w-full">
          <GraphCanvas nodes={nodes} edges={edges} />
        </div>
      )}
    </GlassCard>
  );
}

// ---------- Tasks (Kanban) ----------
const COLUMNS: TaskRow["status"][] = ["todo", "in-progress", "review", "done"];
function TasksTab({ caseId }: { caseId: string }) {
  const qc = useQueryClient();
  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks", caseId],
    queryFn: () => listTasks(caseId),
  });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "medium" as TaskRow["priority"],
  });
  const create = useMutation({
    mutationFn: () =>
      createTask({
        case_id: caseId,
        title: form.title,
        description: form.description,
        priority: form.priority,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks", caseId] });
      setOpen(false);
      setForm({ title: "", description: "", priority: "medium" });
    },
  });
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskRow["status"] }) =>
      updateTaskStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks", caseId] }),
  });
  const del = useMutation({
    mutationFn: (id: string) => deleteTask(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks", caseId] }),
  });

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <Label>Tasks</Label>
          <div className="text-sm font-medium">{tasks.length} total</div>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Task
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New task</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <Input
                placeholder="Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <Textarea
                placeholder="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
              <Select
                value={form.priority}
                onValueChange={(v: any) => setForm({ ...form, priority: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["low", "medium", "high", "critical"].map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button disabled={!form.title || create.isPending} onClick={() => create.mutate()}>
                Create
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        {COLUMNS.map((col) => {
          const items = tasks.filter((t) => t.status === col);
          return (
            <div
              key={col}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                const id = e.dataTransfer.getData("id");
                if (id) setStatus.mutate({ id, status: col });
              }}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  {col.replace("-", " ")}
                </span>
                <span className="mono text-[10.5px] text-muted-foreground">{items.length}</span>
              </div>
              <div className="space-y-2">
                {items.map((t) => (
                  <div
                    key={t.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("id", t.id)}
                    className="glass-subtle cursor-grab rounded-md border border-border p-3 text-sm active:cursor-grabbing"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-medium">{t.title}</div>
                      <PriorityBadge value={t.priority} />
                    </div>
                    {t.description && (
                      <div className="mt-1 text-xs text-muted-foreground line-clamp-2">
                        {t.description}
                      </div>
                    )}
                    <div className="mt-2 flex justify-end">
                      <Button size="sm" variant="ghost" onClick={() => del.mutate(t.id)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
                {items.length === 0 && (
                  <div className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                    Drop tasks here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- People ----------
function PeopleTab({ caseId }: { caseId: string }) {
  const qc = useQueryClient();
  const { data: rows = [] } = useQuery({
    queryKey: ["people", caseId],
    queryFn: () => listPeople(caseId),
  });
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({
    name: "",
    role: "",
    organization: "",
    email: "",
    phone: "",
    location: "",
  });
  const create = useMutation({
    mutationFn: () =>
      createPerson({
        case_id: caseId,
        ...(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v || null])) as any),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["people", caseId] });
      setOpen(false);
      setF({ name: "", role: "", organization: "", email: "", phone: "", location: "" });
    },
  });
  const del = useMutation({
    mutationFn: (id: string) => deletePerson(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["people", caseId] }),
  });
  return (
    <EntityTable
      icon={<Users className="h-3.5 w-3.5" />}
      label="People"
      columns={["Name", "Role", "Organization", "Email", "Phone"]}
      rows={rows}
      render={(p: PersonRow) => [p.name, p.role, p.organization, p.email, p.phone]}
      onDelete={(id) => del.mutate(id)}
      createDialog={{
        open,
        setOpen,
        form: (
          <div className="space-y-3">
            <Input
              placeholder="Name"
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
            />
            <Input
              placeholder="Role"
              value={f.role}
              onChange={(e) => setF({ ...f, role: e.target.value })}
            />
            <Input
              placeholder="Organization"
              value={f.organization}
              onChange={(e) => setF({ ...f, organization: e.target.value })}
            />
            <Input
              placeholder="Email"
              value={f.email}
              onChange={(e) => setF({ ...f, email: e.target.value })}
            />
            <Input
              placeholder="Phone"
              value={f.phone}
              onChange={(e) => setF({ ...f, phone: e.target.value })}
            />
            <Input
              placeholder="Location"
              value={f.location}
              onChange={(e) => setF({ ...f, location: e.target.value })}
            />
          </div>
        ),
        submit: () => create.mutate(),
        disabled: !f.name || create.isPending,
      }}
    />
  );
}
function OrgsTab({ caseId }: { caseId: string }) {
  const qc = useQueryClient();
  const { data: rows = [] } = useQuery({
    queryKey: ["orgs", caseId],
    queryFn: () => listOrgs(caseId),
  });
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", type: "", country: "" });
  const create = useMutation({
    mutationFn: () =>
      createOrg({
        case_id: caseId,
        name: f.name,
        type: f.type || null,
        country: f.country || null,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orgs", caseId] });
      setOpen(false);
      setF({ name: "", type: "", country: "" });
    },
  });
  const del = useMutation({
    mutationFn: (id: string) => deleteOrg(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orgs", caseId] }),
  });
  return (
    <EntityTable
      icon={<Building2 className="h-3.5 w-3.5" />}
      label="Organizations"
      columns={["Name", "Type", "Country"]}
      rows={rows}
      render={(o: OrganizationRow) => [o.name, o.type, o.country]}
      onDelete={(id) => del.mutate(id)}
      createDialog={{
        open,
        setOpen,
        form: (
          <div className="space-y-3">
            <Input
              placeholder="Name"
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
            />
            <Input
              placeholder="Type"
              value={f.type}
              onChange={(e) => setF({ ...f, type: e.target.value })}
            />
            <Input
              placeholder="Country"
              value={f.country}
              onChange={(e) => setF({ ...f, country: e.target.value })}
            />
          </div>
        ),
        submit: () => create.mutate(),
        disabled: !f.name || create.isPending,
      }}
    />
  );
}
function VehiclesTab({ caseId }: { caseId: string }) {
  const qc = useQueryClient();
  const { data: rows = [] } = useQuery({
    queryKey: ["vehicles", caseId],
    queryFn: () => listVehicles(caseId),
  });
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ plate: "", make: "", model: "", color: "", year: "", owner: "" });
  const create = useMutation({
    mutationFn: () =>
      createVehicle({
        case_id: caseId,
        plate: f.plate,
        make: f.make || null,
        model: f.model || null,
        color: f.color || null,
        year: f.year ? Number(f.year) : null,
        owner: f.owner || null,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vehicles", caseId] });
      setOpen(false);
      setF({ plate: "", make: "", model: "", color: "", year: "", owner: "" });
    },
  });
  const del = useMutation({
    mutationFn: (id: string) => deleteVehicle(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vehicles", caseId] }),
  });
  return (
    <EntityTable
      icon={<Car className="h-3.5 w-3.5" />}
      label="Vehicles"
      columns={["Plate", "Make", "Model", "Color", "Year", "Owner"]}
      rows={rows}
      render={(v: VehicleRow) => [v.plate, v.make, v.model, v.color, v.year, v.owner]}
      onDelete={(id) => del.mutate(id)}
      createDialog={{
        open,
        setOpen,
        form: (
          <div className="grid grid-cols-2 gap-3">
            <Input
              placeholder="Plate"
              value={f.plate}
              onChange={(e) => setF({ ...f, plate: e.target.value })}
            />
            <Input
              placeholder="Make"
              value={f.make}
              onChange={(e) => setF({ ...f, make: e.target.value })}
            />
            <Input
              placeholder="Model"
              value={f.model}
              onChange={(e) => setF({ ...f, model: e.target.value })}
            />
            <Input
              placeholder="Color"
              value={f.color}
              onChange={(e) => setF({ ...f, color: e.target.value })}
            />
            <Input
              placeholder="Year"
              value={f.year}
              onChange={(e) => setF({ ...f, year: e.target.value })}
            />
            <Input
              placeholder="Owner"
              value={f.owner}
              onChange={(e) => setF({ ...f, owner: e.target.value })}
            />
          </div>
        ),
        submit: () => create.mutate(),
        disabled: !f.plate || create.isPending,
      }}
    />
  );
}
function LocationsTab({ caseId }: { caseId: string }) {
  const qc = useQueryClient();
  const { data: rows = [] } = useQuery({
    queryKey: ["locations", caseId],
    queryFn: () => listLocations(caseId),
  });
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", address: "", kind: "", notes: "" });
  const create = useMutation({
    mutationFn: () =>
      createLocation({
        case_id: caseId,
        name: f.name,
        address: f.address || null,
        kind: f.kind || null,
        notes: f.notes || null,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["locations", caseId] });
      setOpen(false);
      setF({ name: "", address: "", kind: "", notes: "" });
    },
  });
  const del = useMutation({
    mutationFn: (id: string) => deleteLocation(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["locations", caseId] }),
  });
  return (
    <EntityTable
      icon={<MapPin className="h-3.5 w-3.5" />}
      label="Locations"
      columns={["Name", "Address", "Kind"]}
      rows={rows}
      render={(l: LocationRow) => [l.name, l.address, l.kind]}
      onDelete={(id) => del.mutate(id)}
      createDialog={{
        open,
        setOpen,
        form: (
          <div className="space-y-3">
            <Input
              placeholder="Name"
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
            />
            <Input
              placeholder="Address"
              value={f.address}
              onChange={(e) => setF({ ...f, address: e.target.value })}
            />
            <Input
              placeholder="Kind (e.g. residence, office)"
              value={f.kind}
              onChange={(e) => setF({ ...f, kind: e.target.value })}
            />
            <Textarea
              placeholder="Notes"
              value={f.notes}
              onChange={(e) => setF({ ...f, notes: e.target.value })}
            />
          </div>
        ),
        submit: () => create.mutate(),
        disabled: !f.name || create.isPending,
      }}
    />
  );
}

// ---------- Queue ----------
function QueueTab({ caseId }: { caseId: string }) {
  const { data: jobs = [] } = useQuery({
    queryKey: ["jobs", caseId],
    queryFn: () => listProcessingJobs(caseId),
    refetchInterval: 2000,
  });
  return (
    <GlassCard className="overflow-hidden">
      <SectionHeader label="Processing Queue" count={jobs.length} />
      {jobs.length === 0 ? (
        <Empty msg="No processing jobs yet. Upload evidence to start the AI pipeline." />
      ) : (
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-surface-1/60">
            <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-3 text-left">Stage</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-right">Progress</th>
              <th className="px-4 py-3 text-right">Started</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {jobs.map((j) => (
              <tr key={j.id}>
                <td className="mono px-4 py-3 text-xs uppercase">{j.stage}</td>
                <td className="mono px-4 py-3 text-xs text-muted-foreground">{j.status}</td>
                <td className="px-4 py-3 text-right">
                  <div className="ml-auto h-1.5 w-24 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full bg-primary" style={{ width: `${j.progress ?? 0}%` }} />
                  </div>
                </td>
                <td className="mono px-4 py-3 text-right text-xs text-muted-foreground">
                  {j.started_at ? <RelTime iso={j.started_at} /> : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </GlassCard>
  );
}

// ---------- Reports ----------
const REPORT_TEMPLATES = [
  {
    id: "executive" as const,
    title: "Executive brief",
    desc: "High-level summary for stakeholders",
  },
  {
    id: "forensic" as const,
    title: "Forensic report",
    desc: "Detailed technical evidence analysis",
  },
  {
    id: "timeline" as const,
    title: "Timeline narrative",
    desc: "Chronological event reconstruction",
  },
  { id: "risk" as const, title: "Risk assessment", desc: "Threat and exposure scoring" },
  {
    id: "handoff" as const,
    title: "Handoff package",
    desc: "Complete case export for external counsel",
  },
];
function ReportsTab({ caseId }: { caseId: string }) {
  const qc = useQueryClient();
  const { data: reports = [] } = useQuery({
    queryKey: ["reports", caseId],
    queryFn: () => listReports(caseId),
    refetchInterval: 3000,
  });
  const genFn = useServerFn(generateReportPdf);
  const generate = useMutation({
    mutationFn: (t: (typeof REPORT_TEMPLATES)[number]) =>
      genFn({ data: { caseId, template: t.id, title: t.title } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reports", caseId] });
      toast.success("PDF report generated");
    },
    onError: (e: any) => toast.error(e?.message ?? "Report generation failed"),
  });
  const download = async (path: string, title: string) => {
    try {
      const url = await signedReportUrl(path);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title}.pdf`;
      a.target = "_blank";
      a.click();
    } catch (e: any) {
      toast.error(e?.message ?? "Could not sign URL");
    }
  };
  return (
    <div className="space-y-4">
      <div>
        <Label>Templates</Label>
        <div className="mt-2 grid gap-3 md:grid-cols-3">
          {REPORT_TEMPLATES.map((t) => (
            <GlassCard key={t.id} className="p-4">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                <div className="text-sm font-semibold">{t.title}</div>
              </div>
              <div className="mt-1 text-xs text-muted-foreground">{t.desc}</div>
              <Button
                className="mt-3 w-full"
                size="sm"
                variant="outline"
                disabled={generate.isPending}
                onClick={() => generate.mutate(t)}
              >
                {generate.isPending ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                )}{" "}
                Generate PDF
              </Button>
            </GlassCard>
          ))}
        </div>
      </div>
      <GlassCard className="overflow-hidden">
        <SectionHeader label="Generated" count={reports.length} />
        {reports.length === 0 ? (
          <Empty msg="No reports yet." />
        ) : (
          <ul className="divide-y divide-border">
            {reports.map((r) => (
              <li key={r.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <div className="font-medium truncate">{r.title}</div>
                    <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                      {r.template} • {r.status} • {r.pages ?? 0} pages
                    </div>
                    {r.summary && (
                      <div className="mt-1 max-w-2xl text-xs text-muted-foreground italic line-clamp-2">
                        {r.summary}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <RelTime iso={r.created_at} />
                  {r.status === "ready" && (r as any).storage_path && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => download((r as any).storage_path, r.title)}
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" /> PDF
                    </Button>
                  )}
                  {r.status === "generating" && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </GlassCard>
    </div>
  );
}

// ---------- Comments (case-level thread) ----------
function CommentsTab({ caseId }: { caseId: string }) {
  const qc = useQueryClient();
  const { data: rows = [] } = useQuery({
    queryKey: ["comments", caseId],
    queryFn: () => listComments(caseId),
  });
  const [body, setBody] = useState("");
  const add = useMutation({
    mutationFn: () => createComment({ case_id: caseId, body }),
    onSuccess: () => {
      setBody("");
      qc.invalidateQueries({ queryKey: ["comments", caseId] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });
  const del = useMutation({
    mutationFn: (id: string) => deleteComment(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["comments", caseId] }),
  });

  // realtime
  useEffect(() => {
    const ch = supabase
      .channel(`comments:${caseId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "comments", filter: `case_id=eq.${caseId}` },
        () => qc.invalidateQueries({ queryKey: ["comments", caseId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [caseId, qc]);

  return (
    <GlassCard className="overflow-hidden">
      <SectionHeader label="Case discussion" count={rows.length} />
      <div className="max-h-[520px] overflow-y-auto divide-y divide-border">
        {rows.length === 0 ? (
          <Empty msg="Start the conversation. Comments update live for every case member." />
        ) : (
          rows.map((c) => (
            <div key={c.id} className="flex gap-3 px-5 py-3">
              <div className="mono mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[10px] uppercase tracking-wider text-primary">
                {c.author_id.slice(0, 2)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="mono">{c.author_id.slice(0, 8)}</span> ·{" "}
                  <RelTime iso={c.created_at} />
                </div>
                <div className="mt-1 whitespace-pre-wrap text-sm text-foreground/90">{c.body}</div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => del.mutate(c.id)}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))
        )}
      </div>
      <div className="border-t border-border p-3">
        <div className="flex items-end gap-2">
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={2}
            placeholder="Add a note, hypothesis, or question…"
            className="flex-1"
          />
          <Button disabled={!body.trim() || add.isPending} onClick={() => add.mutate()}>
            {add.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </div>
    </GlassCard>
  );
}

// ---------- Members & invites ----------
function MembersTab({ caseId }: { caseId: string }) {
  const qc = useQueryClient();
  const { data: members = [] } = useQuery({
    queryKey: ["members", caseId],
    queryFn: () => listCaseMembers(caseId),
  });
  const { data: invites = [] } = useQuery({
    queryKey: ["invites", caseId],
    queryFn: () => listCaseInvites(caseId),
  });
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("investigator");
  const invite = useMutation({
    mutationFn: () => createCaseInvite({ case_id: caseId, email, role }),
    onSuccess: () => {
      setEmail("");
      qc.invalidateQueries({ queryKey: ["invites", caseId] });
      toast.success("Invitation created");
    },
    onError: (e: any) => toast.error(e?.message ?? "Only case owners can invite"),
  });
  const remove = useMutation({
    mutationFn: (uid: string) => removeCaseMember(caseId, uid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["members", caseId] }),
  });
  const revoke = useMutation({
    mutationFn: (id: string) => revokeCaseInvite(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invites", caseId] }),
  });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <GlassCard className="overflow-hidden">
        <SectionHeader label="Members" count={members.length} />
        <ul className="divide-y divide-border">
          {members.map((m) => (
            <li key={m.user_id} className="flex items-center justify-between px-5 py-3 text-sm">
              <div className="flex items-center gap-3">
                <div className="mono flex h-8 w-8 items-center justify-center rounded-full bg-surface-2 text-[10px] uppercase text-primary">
                  {m.user_id.slice(0, 2)}
                </div>
                <div>
                  <div className="mono text-xs">{m.user_id.slice(0, 12)}…</div>
                  <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                    {m.role}
                  </div>
                </div>
              </div>
              <Button
                size="sm"
                variant="ghost"
                disabled={m.role === "owner"}
                onClick={() => remove.mutate(m.user_id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </li>
          ))}
          {members.length === 0 && (
            <li className="p-6 text-center text-sm text-muted-foreground">
              You are the sole member.
            </li>
          )}
        </ul>
      </GlassCard>

      <GlassCard className="overflow-hidden">
        <SectionHeader
          label="Pending invites"
          count={invites.length}
          action={
            <Dialog>
              <DialogTrigger asChild>
                <Button size="sm">
                  <UserPlus className="mr-1.5 h-3.5 w-3.5" /> Invite
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Invite to case</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <Input
                    placeholder="teammate@company.com"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Select value={role} onValueChange={setRole}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["viewer", "investigator", "analyst", "owner"].map((r) => (
                        <SelectItem key={r} value={r}>
                          {r}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <DialogFooter>
                  <Button
                    disabled={!email.includes("@") || invite.isPending}
                    onClick={() => invite.mutate()}
                  >
                    Send invite
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          }
        />
        <ul className="divide-y divide-border">
          {invites.map((i) => (
            <li key={i.id} className="flex items-center justify-between px-5 py-3 text-sm">
              <div>
                <div className="font-medium">{i.email}</div>
                <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  {i.role} · {i.accepted_at ? "accepted" : "pending"} ·{" "}
                  <RelTime iso={i.created_at} />
                </div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => revoke.mutate(i.id)}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </li>
          ))}
          {invites.length === 0 && (
            <li className="p-6 text-center text-sm text-muted-foreground">No pending invites.</li>
          )}
        </ul>
      </GlassCard>
    </div>
  );
}

// ---------- AI ----------
function AiTab({ caseId }: { caseId: string }) {
  const [summary, setSummary] = useState<string | null>(null);
  const [risk, setRisk] = useState<any>(null);
  const summarizeFn = useServerFn(summarizeCase);
  const riskFn = useServerFn(scoreCaseRisk);
  const qc = useQueryClient();
  const sm = useMutation({
    mutationFn: () => summarizeFn({ data: { caseId } }),
    onSuccess: (d) => setSummary(d.summary),
    onError: (e: any) => toast.error(e?.message ?? "AI failed"),
  });
  const rm = useMutation({
    mutationFn: () => riskFn({ data: { caseId } }),
    onSuccess: (d) => {
      setRisk(d);
      qc.invalidateQueries({ queryKey: ["case", caseId] });
    },
    onError: (e: any) => toast.error(e?.message ?? "AI failed"),
  });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <GlassCard className="p-5">
        <div className="flex items-center justify-between">
          <Label>Executive brief</Label>
          <Button size="sm" onClick={() => sm.mutate()} disabled={sm.isPending}>
            {sm.isPending ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            )}{" "}
            Generate
          </Button>
        </div>
        <div className="mt-3 min-h-[8rem] whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
          {summary ?? (
            <span className="text-muted-foreground">
              Run AI to generate a briefing from the case description, evidence, and timeline.
            </span>
          )}
        </div>
      </GlassCard>
      <GlassCard className="p-5">
        <div className="flex items-center justify-between">
          <Label>Risk analysis</Label>
          <Button size="sm" onClick={() => rm.mutate()} disabled={rm.isPending}>
            {rm.isPending ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <ShieldAlert className="mr-1.5 h-3.5 w-3.5" />
            )}{" "}
            Score
          </Button>
        </div>
        {risk ? (
          <div className="mt-3 space-y-3 text-sm">
            <div className="flex items-baseline gap-3">
              <div className="mono text-4xl font-bold">{risk.score}</div>
              <div className="mono text-xs uppercase tracking-widest text-muted-foreground">
                {risk.level}
              </div>
            </div>
            {risk.drivers?.length > 0 && (
              <div>
                <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  Drivers
                </div>
                <ul className="mt-1 list-disc pl-5 text-xs">
                  {risk.drivers.map((d: string, i: number) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
            )}
            {risk.recommendation && (
              <div className="text-xs text-muted-foreground italic">"{risk.recommendation}"</div>
            )}
          </div>
        ) : (
          <div className="mt-3 min-h-[8rem] text-sm text-muted-foreground">
            Score the case's risk profile using AI analysis.
          </div>
        )}
      </GlassCard>
    </div>
  );
}

// ---------- Shared UI ----------
function Label({ children }: { children: React.ReactNode }) {
  return (
    <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
      {children}
    </div>
  );
}
function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5 text-sm">{value}</div>
    </div>
  );
}
function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5 text-lg font-semibold">{value}</div>
    </div>
  );
}
function Empty({ msg }: { msg: string }) {
  return <div className="p-10 text-center text-sm text-muted-foreground">{msg}</div>;
}
function SectionHeader({
  label,
  count,
  action,
}: {
  label: string;
  count?: number;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border-b border-border px-4 py-3">
      <div>
        <Label>{label}</Label>
        {count !== undefined && (
          <div className="text-sm font-medium">
            {count} {count === 1 ? "item" : "items"}
          </div>
        )}
      </div>
      {action}
    </div>
  );
}

function EntityTable<T extends { id: string }>({
  icon,
  label,
  columns,
  rows,
  render,
  onDelete,
  createDialog,
}: {
  icon: React.ReactNode;
  label: string;
  columns: string[];
  rows: T[];
  render: (r: T) => (string | number | null | undefined)[];
  onDelete: (id: string) => void;
  createDialog: {
    open: boolean;
    setOpen: (v: boolean) => void;
    form: React.ReactNode;
    submit: () => void;
    disabled: boolean;
  };
}) {
  return (
    <GlassCard className="overflow-hidden">
      <SectionHeader
        label={label}
        count={rows.length}
        action={
          <Dialog open={createDialog.open} onOpenChange={createDialog.setOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                {icon}
                <span className="ml-1.5">Add</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New {label.slice(0, -1)}</DialogTitle>
              </DialogHeader>
              {createDialog.form}
              <DialogFooter>
                <Button disabled={createDialog.disabled} onClick={createDialog.submit}>
                  Create
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />
      {rows.length === 0 ? (
        <Empty msg={`No ${label.toLowerCase()} yet.`} />
      ) : (
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-surface-1/60">
            <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
              {columns.map((c) => (
                <th key={c} className="px-4 py-3 text-left font-medium">
                  {c}
                </th>
              ))}
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => {
              const cells = render(r);
              return (
                <tr key={r.id} className="hover:bg-surface-1/60">
                  {cells.map((v, i) => (
                    <td key={i} className="px-4 py-3">
                      {v ?? <span className="text-muted-foreground">—</span>}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="ghost" onClick={() => onDelete(r.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </GlassCard>
  );
}
