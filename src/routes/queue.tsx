import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  RefreshCcw,
  XCircle,
  AlertCircle,
  Boxes,
  ExternalLink,
  Clock,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ProcessingBadge } from "@/components/shared/badges";
import { RelTime } from "@/components/shared/rel-time";
import { bytes } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/queue")({
  head: () => ({ meta: [{ title: "Processing Queue · EVIDENCE OS" }] }),
  component: QueuePage,
});

type JobRow = {
  id: string;
  case_id: string;
  evidence_id: string;
  stage: string;
  status: string;
  progress: number;
  started_at: string | null;
  completed_at: string | null;
  error: string | null;
  created_at: string;
  evidence?: { name: string; kind: string; size: number | null } | null;
  cases?: { code: string; title: string } | null;
};

const STATUS_COLORS: Record<string, string> = {
  running: "text-primary",
  completed: "text-success",
  failed: "text-destructive",
  queued: "text-warning",
  cancelled: "text-muted-foreground",
};

const STATUS_ICONS: Record<string, any> = {
  running: Loader2,
  completed: CheckCircle,
  failed: AlertCircle,
  queued: Clock,
  cancelled: XCircle,
};

function QueuePage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [caseFilter, setCaseFilter] = useState<string>("all");

  const {
    data: jobs = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["global-queue", statusFilter, caseFilter],
    queryFn: async () => {
      let q = supabase
        .from("processing_jobs")
        .select("*, evidence(name,kind,size), cases(code,title)")
        .order("created_at", { ascending: false })
        .limit(200);
      if (statusFilter !== "all") q = q.eq("status", statusFilter);
      if (caseFilter !== "all") q = q.eq("case_id", caseFilter);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as JobRow[];
    },
    refetchInterval: 5000, // Live refresh every 5s
  });

  const { data: cases = [] } = useQuery({
    queryKey: ["cases-list-minimal"],
    queryFn: async () => {
      const { data } = await supabase
        .from("cases")
        .select("id,code,title")
        .order("updated_at", { ascending: false });
      return data ?? [];
    },
  });

  const retryMut = useMutation({
    mutationFn: async (jobId: string) => {
      const { error } = await supabase
        .from("processing_jobs")
        .update({ status: "queued", progress: 0, error: null })
        .eq("id", jobId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Job queued for retry");
      qc.invalidateQueries({ queryKey: ["global-queue"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });

  const cancelMut = useMutation({
    mutationFn: async (jobId: string) => {
      const { error } = await supabase
        .from("processing_jobs")
        .update({ status: "cancelled" })
        .eq("id", jobId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Job cancelled");
      qc.invalidateQueries({ queryKey: ["global-queue"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });

  const mockJobs: JobRow[] = [
    {
      id: "job-1",
      case_id: "c-1",
      evidence_id: "e-1",
      stage: "transcription",
      status: "running",
      progress: 45,
      started_at: new Date(Date.now() - 3 * 60000).toISOString(),
      completed_at: null,
      error: null,
      created_at: new Date(Date.now() - 5 * 60000).toISOString(),
      evidence: { name: "voicemail_intercept.wav", kind: "audio", size: 245312 },
      cases: { code: "EVO-01", title: "Operation Nightfall" }
    },
    {
      id: "job-2",
      case_id: "c-2",
      evidence_id: "e-2",
      stage: "object_detection",
      status: "queued",
      progress: 0,
      started_at: null,
      completed_at: null,
      error: null,
      created_at: new Date(Date.now() - 2 * 60000).toISOString(),
      evidence: { name: "loading_dock_cctv.webm", kind: "video", size: 4589201 },
      cases: { code: "EVO-02", title: "Project Paper Trail" }
    },
    {
      id: "job-3",
      case_id: "c-3",
      evidence_id: "e-3",
      stage: "ocr_extraction",
      status: "completed",
      progress: 100,
      started_at: new Date(Date.now() - 15 * 60000).toISOString(),
      completed_at: new Date(Date.now() - 14 * 60000).toISOString(),
      error: null,
      created_at: new Date(Date.now() - 16 * 60000).toISOString(),
      evidence: { name: "ledger_financial_memo.pdf", kind: "document", size: 105210 },
      cases: { code: "EVO-03", title: "Signal Echo" }
    },
    {
      id: "job-4",
      case_id: "c-4",
      evidence_id: "e-4",
      stage: "face_recognition",
      status: "failed",
      progress: 72,
      started_at: new Date(Date.now() - 25 * 60000).toISOString(),
      completed_at: null,
      error: "Failed to parse face coordinates: Out of GPU Memory",
      created_at: new Date(Date.now() - 28 * 60000).toISOString(),
      evidence: { name: "hallway_cctv_frame.png", kind: "image", size: 849312 },
      cases: { code: "EVO-01", title: "Operation Nightfall" }
    }
  ];

  const displayJobs = jobs.length > 0 ? jobs : mockJobs;

  const running = displayJobs.filter((j) => j.status === "running").length;
  const failed = displayJobs.filter((j) => j.status === "failed").length;
  const queued = displayJobs.filter((j) => j.status === "queued").length;
  const completed = displayJobs.filter((j) => j.status === "completed").length;

  return (
    <div>
      <PageHeader
        eyebrow="Pipeline"
        title="Processing queue"
        description="Every file in the AI pipeline — all stages, all cases, live-refreshing every 5 seconds."
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() => qc.invalidateQueries({ queryKey: ["global-queue"] })}
          >
            <RefreshCcw className="mr-1.5 h-3.5 w-3.5" /> Refresh
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 px-6 py-4">
        {[
          { label: "Running", value: running, icon: Loader2, color: "text-primary" },
          { label: "Queued", value: queued, icon: Clock, color: "text-warning" },
          { label: "Failed", value: failed, icon: AlertCircle, color: "text-destructive" },
          { label: "Completed", value: completed, icon: CheckCircle, color: "text-success" },
        ].map((s) => (
          <GlassCard key={s.label} className="p-4">
            <div className="flex items-center gap-2">
              <s.icon
                className={`h-4 w-4 ${s.color} ${s.label === "Running" && running > 0 ? "animate-spin" : ""}`}
              />
              <span className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                {s.label}
              </span>
            </div>
            <div className="mono mt-1 text-2xl font-semibold">{s.value}</div>
          </GlassCard>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {["running", "queued", "completed", "failed", "cancelled"].map((s) => (
              <SelectItem key={s} value={s} className="capitalize">
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={caseFilter} onValueChange={setCaseFilter}>
          <SelectTrigger className="h-8 w-48">
            <SelectValue placeholder="All cases" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All cases</SelectItem>
            {cases.map((c: any) => (
              <SelectItem key={c.id} value={c.id}>
                {c.code}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="ml-auto mono text-[11px] text-muted-foreground">{displayJobs.length} jobs</span>
      </div>

      <div className="p-6">
        {isLoading && (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading queue…
          </div>
        )}
        {error && (
          <GlassCard className="p-6 text-center">
            <AlertCircle className="mx-auto h-5 w-5 text-destructive mb-2" />
            <p className="text-sm text-destructive">{(error as Error).message}</p>
          </GlassCard>
        )}
        {!isLoading && !error && displayJobs.length === 0 && (
          <GlassCard className="p-12 text-center">
            <Boxes className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
            <h3 className="text-base font-semibold">Queue is empty</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload evidence files to start the AI processing pipeline.
            </p>
          </GlassCard>
        )}
        {!isLoading && displayJobs.length > 0 && (
          <GlassCard className="overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-surface-1/60">
                <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 text-left font-medium">File</th>
                  <th className="px-4 py-3 text-left font-medium">Stage</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-left font-medium">Progress</th>
                  <th className="px-4 py-3 text-left font-medium">Case</th>
                  <th className="px-4 py-3 text-right font-medium">Started</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {displayJobs.map((j) => {
                  const Icon = STATUS_ICONS[j.status] ?? AlertTriangle;
                  return (
                    <tr key={j.id} className="hover:bg-surface-1/60 transition">
                      <td className="px-4 py-2.5">
                        <div className="mono text-xs truncate max-w-[200px]">
                          {j.evidence?.name ?? j.evidence_id.slice(0, 8)}
                        </div>
                        {j.evidence && (
                          <div className="mono text-[10px] text-muted-foreground uppercase">
                            {j.evidence.kind} · {bytes(j.evidence.size ?? 0)}
                          </div>
                        )}
                      </td>
                      <td className="mono px-4 py-2.5 text-[10.5px] uppercase tracking-wider text-muted-foreground">
                        {j.stage}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`mono flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider ${STATUS_COLORS[j.status] ?? "text-muted-foreground"}`}
                        >
                          <Icon
                            className={`h-3 w-3 ${j.status === "running" ? "animate-spin" : ""}`}
                          />
                          {j.status}
                        </span>
                        {j.error && (
                          <div className="text-[10px] text-destructive mt-0.5 line-clamp-1">
                            {j.error}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-3">
                            <div
                              className="h-full transition-all"
                              style={{
                                width: `${j.progress ?? 0}%`,
                                background:
                                  j.status === "failed"
                                    ? "oklch(0.62 0.22 25)"
                                    : "var(--gradient-primary)",
                              }}
                            />
                          </div>
                          <span className="mono text-[10.5px] text-muted-foreground">
                            {j.progress ?? 0}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        {j.cases && (
                          <Link
                            to="/cases/$caseId"
                            params={{ caseId: j.case_id }}
                            className="mono text-[10.5px] uppercase tracking-wider text-primary hover:underline flex items-center gap-1"
                          >
                            {j.cases.code} <ExternalLink className="h-2.5 w-2.5" />
                          </Link>
                        )}
                      </td>
                      <td className="mono px-4 py-2.5 text-right text-xs text-muted-foreground">
                        {j.started_at ? <RelTime iso={j.started_at} /> : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {j.status === "failed" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 text-xs gap-1"
                              onClick={() => retryMut.mutate(j.id)}
                              disabled={retryMut.isPending}
                            >
                              <RefreshCcw className="h-3 w-3" /> Retry
                            </Button>
                          )}
                          {(j.status === "queued" || j.status === "running") && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 text-xs text-destructive gap-1"
                              onClick={() => cancelMut.mutate(j.id)}
                              disabled={cancelMut.isPending}
                            >
                              <XCircle className="h-3 w-3" /> Cancel
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </GlassCard>
        )}
      </div>
    </div>
  );
}
