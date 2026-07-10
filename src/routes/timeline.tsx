import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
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
  Search,
  Filter,
  Calendar,
  ChevronRight,
  AlertCircle,
  RefreshCcw,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { RelTime } from "@/components/shared/rel-time";
import { shortDate } from "@/lib/format";
import { pythonClient } from "@/lib/python-engine-client";
import { toast } from "sonner";

export const Route = createFileRoute("/timeline")({
  head: () => ({ meta: [{ title: "Timeline · EVIDENCE OS" }] }),
  component: GlobalTimelinePage,
});

type TLEvent = {
  id: string;
  case_id: string;
  ts: string;
  title: string;
  kind: string;
  actor: string | null;
  location: string | null;
  description: string | null;
  confidence: number | null;
  cases?: { code: string; title: string } | null;
};

const kindColors: Record<string, string> = {
  evidence: "oklch(0.78 0.14 210)",
  location: "oklch(0.72 0.16 155)",
  person: "oklch(0.72 0.18 295)",
  communication: "oklch(0.78 0.16 75)",
  system: "oklch(0.68 0.02 260)",
  note: "oklch(0.65 0.22 15)",
};

const KINDS = ["all", "evidence", "location", "person", "communication", "system", "note"] as const;
const LIMIT = 200;

function GlobalTimelinePage() {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<string>("all");
  const [caseFilter, setCaseFilter] = useState<string>("all");
  const [analyzing, setAnalyzing] = useState(false);

  const {
    data: events = [],
    isLoading,
    error,
    refetch: refetchEvents,
  } = useQuery({
    queryKey: ["global-timeline"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("timeline_events")
        .select("*, cases(code, title)")
        .order("ts", { ascending: false })
        .limit(LIMIT);
      if (error) throw error;
      return (data ?? []) as TLEvent[];
    },
    staleTime: 30_000,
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

  interface AnalysisFinding {
    id: string;
    case_id: string;
    kind: "gap" | "contradiction" | "anomalous_sequence";
    title: string;
    description: string;
    confidence: number | null;
    severity: "low" | "medium" | "high" | "critical";
    meta: Record<string, unknown> | null;
    created_at: string;
  }

  // Query ChronoTwin findings for selected case
  const { data: findings = [] as AnalysisFinding[], refetch: refetchFindings } = useQuery({
    queryKey: ["timeline-findings", caseFilter],
    queryFn: async () => {
      if (caseFilter === "all") return [];

      const client = supabase as unknown as import("@supabase/supabase-js").SupabaseClient<{
        public: {
          Tables: {
            analysis_findings: {
              Row: {
                id: string;
                case_id: string;
                kind: "gap" | "contradiction" | "anomalous_sequence";
                title: string;
                description: string;
                confidence: number | null;
                severity: "low" | "medium" | "high" | "critical";
                meta: Record<string, unknown> | null;
                created_at: string;
              };
            };
          };
        };
      }>;

      const { data, error } = await client
        .from("analysis_findings")
        .select("*")
        .eq("case_id", caseFilter);
      if (error) throw error;
      return data ?? [];
    },
    enabled: caseFilter !== "all",
  });

  const handleRunChronoTwin = async () => {
    if (caseFilter === "all") return;
    setAnalyzing(true);
    const toastId = toast.loading("Invoking ChronoTwin analysis engine...");
    try {
      await pythonClient.analyzeTimeline(caseFilter);
      toast.success("ChronoTwin analysis successfully completed.", { id: toastId });
      refetchFindings();
      refetchEvents();
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      toast.error(`ChronoTwin analysis failed: ${errMsg}`, { id: toastId });
    } finally {
      setAnalyzing(false);
    }
  };

  const filtered = useMemo(
    () =>
      events.filter(
        (e) =>
          (kind === "all" || e.kind === kind) &&
          (caseFilter === "all" || e.case_id === caseFilter) &&
          (q === "" ||
            (e.title + (e.actor ?? "") + (e.description ?? ""))
              .toLowerCase()
              .includes(q.toLowerCase())),
      ),
    [events, kind, caseFilter, q],
  );

  const sorted = useMemo(
    () => [...filtered].sort((a, b) => +new Date(a.ts) - +new Date(b.ts)),
    [filtered],
  );
  const min = sorted.length ? +new Date(sorted[0].ts) : 0;
  const max = sorted.length ? +new Date(sorted[sorted.length - 1].ts) : 1;
  const span = Math.max(1, max - min);

  const gaps = findings.filter((f) => f.kind === "gap");
  const contradictions = findings.filter((f) => f.kind === "contradiction");

  return (
    <div>
      <PageHeader
        eyebrow="Interactive Timeline"
        title="Global timeline"
        description="Every event across every investigation, correlated on a single interactive timeline. Filter, search, and jump to related evidence."
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search events…"
            className="h-8 w-64 pl-8"
          />
        </div>
        <span className="mono flex items-center gap-1 text-[10.5px] uppercase tracking-wider text-muted-foreground">
          <Filter className="h-3 w-3" /> Kind
        </span>
        <div className="flex items-center gap-1 rounded-md border border-border bg-surface-1 p-0.5">
          {KINDS.map((k) => (
            <button
              key={k}
              onClick={() => setKind(k)}
              className={`rounded px-2 py-1 text-[11px] capitalize transition ${kind === k ? "bg-surface-3 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {k}
            </button>
          ))}
        </div>
        <Select value={caseFilter} onValueChange={setCaseFilter}>
          <SelectTrigger className="h-8 w-48">
            <SelectValue placeholder="All cases" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All cases</SelectItem>
            {cases.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.code} — {c.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {caseFilter !== "all" && (
          <Button
            size="sm"
            variant="outline"
            onClick={handleRunChronoTwin}
            disabled={analyzing}
            className="gap-1.5 h-8 bg-surface-2 hover:bg-surface-3 text-[11px]"
          >
            <RefreshCcw className={`h-3.5 w-3.5 ${analyzing ? "animate-spin" : ""}`} />
            Run ChronoTwin Analysis
          </Button>
        )}

        <span className="ml-auto mono text-[11px] text-muted-foreground">
          {isLoading ? "loading…" : `${filtered.length} events`}
        </span>
      </div>

      <div className="p-6 space-y-6">
        {/* Render ChronoTwin Findings */}
        {caseFilter !== "all" && findings.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <GlassCard className="p-4 border-l-4 border-l-warning" glow>
              <h3 className="font-semibold text-sm flex items-center gap-1.5 mb-2">
                <AlertCircle className="h-4 w-4 text-warning" />
                Detected Timeline Gaps ({gaps.length})
              </h3>
              {gaps.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No significant timeline gaps detected.
                </p>
              ) : (
                <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {gaps.map((gap) => (
                    <li
                      key={gap.id}
                      className="text-xs p-2 rounded bg-surface-2/50 border border-border"
                    >
                      <div className="font-medium">{gap.title}</div>
                      <div className="text-muted-foreground mt-0.5">{gap.description}</div>
                      <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                        <span>Confidence: {Math.round((gap.confidence ?? 0) * 100)}%</span>
                        <span className="capitalize px-1.5 py-0.5 rounded bg-warning/10 text-warning">
                          {gap.severity}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </GlassCard>

            <GlassCard className="p-4 border-l-4 border-l-destructive" glow>
              <h3 className="font-semibold text-sm flex items-center gap-1.5 mb-2">
                <AlertCircle className="h-4 w-4 text-destructive" />
                Detected Contradictions ({contradictions.length})
              </h3>
              {contradictions.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No spatial/location contradictions detected.
                </p>
              ) : (
                <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {contradictions.map((c) => (
                    <li
                      key={c.id}
                      className="text-xs p-2 rounded bg-surface-2/50 border border-border"
                    >
                      <div className="font-medium text-destructive">{c.title}</div>
                      <div className="text-muted-foreground mt-0.5">{c.description}</div>
                      <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                        <span>Confidence: {Math.round((c.confidence ?? 0) * 100)}%</span>
                        <span className="capitalize px-1.5 py-0.5 rounded bg-destructive/10 text-destructive">
                          {c.severity || "high"}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </GlassCard>
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading timeline…
          </div>
        )}

        {/* Error */}
        {error && (
          <GlassCard className="p-6 text-center">
            <AlertCircle className="mx-auto h-5 w-5 text-destructive mb-2" />
            <p className="text-sm text-destructive">
              Failed to load timeline: {(error as Error).message}
            </p>
          </GlassCard>
        )}

        {/* Empty */}
        {!isLoading && !error && filtered.length === 0 && (
          <GlassCard className="p-12 text-center">
            <Calendar className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
            <h3 className="text-base font-semibold">No timeline events</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {events.length === 0
                ? "Open a case and add timeline events to see them here."
                : "No events match your current filters."}
            </p>
          </GlassCard>
        )}

        {/* Visual track */}
        {!isLoading && sorted.length > 0 && (
          <GlassCard className="p-6" glow>
            <div className="mono flex items-center justify-between text-[10.5px] uppercase tracking-wider text-muted-foreground mb-4">
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" /> {shortDate(new Date(min).toISOString())}
              </span>
              <span>{sorted.length} events plotted</span>
              <span>{shortDate(new Date(max).toISOString())}</span>
            </div>
            <div className="relative h-2 rounded-full bg-surface-3">
              <div
                className="absolute inset-y-0 left-0 rounded-full w-full"
                style={{
                  background:
                    "linear-gradient(90deg, oklch(0.78 0.14 210 / 0.4), oklch(0.62 0.18 295 / 0.4))",
                }}
              />
            </div>
            <div className="relative mt-4 h-16">
              {sorted.map((e, i) => {
                const left = ((+new Date(e.ts) - min) / span) * 100;
                return (
                  <div
                    key={e.id}
                    className="absolute -translate-x-1/2 group cursor-pointer"
                    style={{ left: `${left}%`, top: i % 2 === 0 ? 0 : 28 }}
                    title={`${e.title} — ${shortDate(e.ts)}`}
                  >
                    <div
                      className="h-3 w-3 rounded-full ring-2 ring-background transition-transform group-hover:scale-150"
                      style={{
                        background: kindColors[e.kind] ?? "oklch(0.68 0.02 260)",
                        boxShadow: `0 0 8px ${kindColors[e.kind] ?? "oklch(0.68 0.02 260)"}`,
                      }}
                    />
                  </div>
                );
              })}
            </div>
            {/* Legend */}
            <div className="mt-4 flex flex-wrap gap-3">
              {Object.entries(kindColors).map(([k, c]) => (
                <span
                  key={k}
                  className="mono flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider text-muted-foreground"
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: c }} />
                  {k}
                </span>
              ))}
            </div>
          </GlassCard>
        )}

        {/* Event list */}
        {!isLoading && sorted.length > 0 && (
          <GlassCard className="overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-surface-1/60">
                <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 text-left font-medium">Timestamp</th>
                  <th className="px-4 py-3 text-left font-medium">Kind</th>
                  <th className="px-4 py-3 text-left font-medium">Event</th>
                  <th className="px-4 py-3 text-left font-medium">Actor</th>
                  <th className="px-4 py-3 text-left font-medium">Case</th>
                  <th className="px-4 py-3 text-right font-medium">Confidence</th>
                  <th className="px-4 py-3 text-right font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sorted
                  .slice()
                  .reverse()
                  .map((e) => (
                    <tr key={e.id} className="group hover:bg-surface-1/60 transition">
                      <td className="mono px-4 py-2.5 text-[11px] text-muted-foreground whitespace-nowrap">
                        <div>{shortDate(e.ts)}</div>
                        <div>{new Date(e.ts).toLocaleTimeString()}</div>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="inline-flex items-center gap-1.5 mono text-[10.5px] uppercase tracking-wider">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ background: kindColors[e.kind] ?? "oklch(0.68 0.02 260)" }}
                          />
                          {e.kind}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium">{e.title}</div>
                        {e.description && (
                          <div className="text-xs text-muted-foreground line-clamp-1">
                            {e.description}
                          </div>
                        )}
                      </td>
                      <td className="mono px-4 py-2.5 text-xs text-muted-foreground">
                        {e.actor ?? "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        {e.cases && (
                          <Link
                            to="/cases/$caseId"
                            params={{ caseId: e.case_id }}
                            className="mono text-[10.5px] uppercase tracking-wider text-primary hover:underline"
                          >
                            {e.cases.code}
                          </Link>
                        )}
                      </td>
                      <td className="mono px-4 py-2.5 text-right text-xs">
                        {e.confidence != null ? (
                          <span
                            className={
                              e.confidence >= 80
                                ? "text-success"
                                : e.confidence >= 60
                                  ? "text-warning"
                                  : "text-muted-foreground"
                            }
                          >
                            {e.confidence}%
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Link to="/cases/$caseId" params={{ caseId: e.case_id }}>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100"
                          >
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </GlassCard>
        )}
      </div>
    </div>
  );
}
