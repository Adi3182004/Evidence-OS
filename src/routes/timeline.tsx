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
  ChevronDown,
  AlertCircle,
  RefreshCcw,
  MapPin,
  User,
  FileSearch,
  Gauge,
  X,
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
  const [expandedId, setExpandedId] = useState<string | null>(null);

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
    () => {
      const seen = new Set<string>();
      return events.filter(
        (e) => {
          const match =
            (kind === "all" || e.kind === kind) &&
            (caseFilter === "all" || e.case_id === caseFilter) &&
            (q === "" ||
              (e.title + (e.actor ?? "") + (e.description ?? ""))
                .toLowerCase()
                .includes(q.toLowerCase()));
          if (!match) return false;
          // Strip trailing #\d+ suffix to deduplicate identical loop-seeded events
          const cleanTitle = e.title.replace(/\s*#\d+$/, "").trim();
          if (seen.has(cleanTitle)) return false;
          seen.add(cleanTitle);
          return true;
        }
      );
    },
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
  const expandedEvent = useMemo(
    () => events.find((e) => e.id === expandedId),
    [events, expandedId],
  );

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

        {!isLoading && sorted.length > 0 && (
          <GlassCard className="p-6 overflow-hidden space-y-4" glow>
            <div className="mono flex items-center justify-between text-[10.5px] uppercase tracking-wider text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                Start: {shortDate(new Date(min).toISOString())}
              </span>
              <div className="text-center">
                <span className="text-foreground font-semibold">{sorted.length} events correlated</span>
                <span className="ml-2 text-muted-foreground">into timeline swimlanes</span>
              </div>
              <span>End: {shortDate(new Date(max).toISOString())}</span>
            </div>

            {/* Gantt / Swimlane Board Wrapper */}
            <div className="w-full overflow-x-auto">
              <div className="border border-border/80 rounded-xl overflow-hidden bg-surface-1/20 divide-y divide-border/60 min-w-[768px]">
                {/* Timeline Header Row (Dates) */}
                <div className="grid grid-cols-[160px_1fr] bg-surface-2/60 text-xs font-semibold select-none">
                  <div className="px-4 py-2 border-r border-border/60 mono uppercase tracking-wider text-[10px] text-muted-foreground">Lanes</div>
                  <div className="relative h-8 flex items-center justify-between px-4">
                    {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((pct) => {
                      const timeOffset = min + (span * pct) / 100;
                      return (
                        <div
                          key={pct}
                          className="absolute text-[9px] mono text-muted-foreground/60 border-l border-border/20 h-full pt-2 pl-1"
                          style={{ left: `${pct}%` }}
                        >
                          {new Date(timeOffset).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Swimlane Rows */}
                {[
                  { id: "person", label: "Access Swipes", icon: "👤", color: "oklch(0.72 0.18 295)" },
                  { id: "communication", label: "Comms Traffic", icon: "✉️", color: "oklch(0.78 0.16 75)" },
                  { id: "evidence", label: "File Evidence", icon: "📁", color: "oklch(0.78 0.14 210)" },
                  { id: "system", label: "System Logs", icon: "⚙️", color: "oklch(0.75 0.17 155)" },
                  { id: "note", label: "Analyst Notes", icon: "📝", color: "oklch(0.65 0.22 15)" },
                ].map((lane) => {
                  const laneEvents = sorted.filter((e) => {
                    const k = (e.kind || "").toLowerCase();
                    const lid = lane.id;
                    if (lid === "person") return k.includes("person") || k.includes("badge") || k.includes("swipe") || k.includes("door") || k.includes("user");
                    if (lid === "communication") return k.includes("communication") || k.includes("chat") || k.includes("email") || k.includes("call") || k.includes("message");
                    if (lid === "evidence") return k.includes("evidence") || k.includes("file") || k.includes("document") || k.includes("attachment") || k.includes("pdf") || k.includes("csv");
                    if (lid === "system") return k.includes("system") || k.includes("log") || k.includes("network") || k.includes("alert") || k.includes("alarm") || k.includes("cctv");
                    if (lid === "note") return k.includes("note") || k.includes("finding") || k.includes("observation") || k.includes("gap") || k.includes("contradiction");
                    return k === lid;
                  });

                  // Sort events chronologically to process row mapping correctly
                  const laneEventsSorted = [...laneEvents].sort((a, b) => +new Date(a.ts) - +new Date(b.ts));

                  // Calculate non-overlapping vertical slots
                  const rows: number[][] = [];
                  const peMap = new Map<string, { left: number; width: number; rowIndex: number }>();
                  const pillWidthPercent = 18; // Make pills wider for better readability

                  laneEventsSorted.forEach((e) => {
                    const rawLeft = ((+new Date(e.ts) - min) / (span || 1)) * 100;
                    const left = Math.max(0, Math.min(rawLeft, 100 - pillWidthPercent));
                    const right = left + pillWidthPercent;

                    let rowIndex = 0;
                    while (true) {
                      const row = rows[rowIndex];
                      if (!row) {
                        rows[rowIndex] = [right];
                        break;
                      }
                      // Check overlap with the last element on this row (since events are sorted)
                      const lastRight = row[row.length - 1];
                      if (left >= lastRight + 1) { // 1% spacing buffer
                        row.push(right);
                        break;
                      }
                      rowIndex++;
                    }
                    peMap.set(e.id, { left, width: pillWidthPercent, rowIndex });
                  });

                  const totalRows = Math.max(1, rows.length);
                  const laneHeight = totalRows * 38 + 12; // 38px per row, plus vertical margins

                  return (
                    <div
                      key={lane.id}
                      className="grid grid-cols-[160px_1fr] transition hover:bg-surface-2/10 border-b border-border/40 last:border-b-0"
                      style={{ minHeight: `${laneHeight}px` }}
                    >
                      <div className="px-4 py-3 border-r border-border/60 bg-surface-2/20 flex items-center gap-2">
                        <span className="text-sm">{lane.icon}</span>
                        <div>
                          <div className="font-semibold text-xs text-foreground/90 leading-none">{lane.label}</div>
                          <div className="text-[9px] mono text-muted-foreground mt-0.5">{laneEvents.length} items</div>
                        </div>
                      </div>
                      <div className="relative w-full overflow-x-hidden" style={{ height: `${laneHeight}px` }}>
                        {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((pct) => (
                          <div
                            key={pct}
                            className="absolute inset-y-0 w-px border-l border-dashed border-border/20 pointer-events-none"
                            style={{ left: `${pct}%` }}
                          />
                        ))}
                        {laneEventsSorted.map((e) => {
                          const pe = peMap.get(e.id)!;
                          const isSel = expandedId === e.id;
                          return (
                            <div
                              key={e.id}
                              onClick={() => setExpandedId(isSel ? null : e.id)}
                              className={`absolute rounded-lg border px-3 py-1 cursor-pointer select-none transition-all flex items-center justify-between text-xs overflow-hidden ${
                                isSel
                                  ? "shadow-[0_0_12px_rgba(255,255,255,0.15)] ring-2 ring-primary border-primary"
                                  : "hover:-translate-y-0.5 hover:shadow-lg border-border"
                              }`}
                              style={{
                                left: `${pe.left}%`,
                                width: `${pe.width}%`,
                                top: `${pe.rowIndex * 38 + 6}px`,
                                height: "30px",
                                background: `linear-gradient(135deg, ${lane.color}35 0%, ${lane.color}15 100%)`,
                                borderColor: `${lane.color}50`,
                              }}
                            >
                              <div
                                className="truncate text-[10px] font-bold"
                                style={{ color: lane.color }}
                                title={e.title}
                              >
                                {e.title}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Legend */}
            <div className="mt-2 flex flex-wrap gap-4 border-t border-border/50 pt-3 justify-end text-[11px] text-muted-foreground">
              <span>💡 Click any lane pill to expand full incident logs below.</span>
              <span className="mono">X-axis interval: {Math.round(span / 60000)} minutes total duration</span>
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
                  .map((e) => {
                    const isExpanded = expandedId === e.id;
                    return (
                      <>
                        <tr
                          key={e.id}
                          className="group hover:bg-surface-1/60 transition cursor-pointer"
                          onClick={() => setExpandedId(isExpanded ? null : e.id)}
                        >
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
                                onClick={(ev) => ev.stopPropagation()}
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
                            {isExpanded
                              ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground ml-auto" />
                              : <ChevronRight className="h-3.5 w-3.5 text-muted-foreground ml-auto opacity-0 group-hover:opacity-100" />
                            }
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr key={`${e.id}-detail`} className="bg-surface-1/30">
                            <td colSpan={7} className="px-6 py-4">
                              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                                <div className="rounded-md border border-border bg-surface-1 p-3">
                                  <div className="mono text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-1.5">
                                    <Calendar className="h-3 w-3" /> Timestamp
                                  </div>
                                  <div className="text-sm font-medium">{new Date(e.ts).toLocaleString()}</div>
                                </div>
                                {e.actor && (
                                  <div className="rounded-md border border-border bg-surface-1 p-3">
                                    <div className="mono text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-1.5">
                                      <User className="h-3 w-3" /> Actor / Subject
                                    </div>
                                    <div className="text-sm font-medium">{e.actor}</div>
                                  </div>
                                )}
                                {e.location && (
                                  <div className="rounded-md border border-border bg-surface-1 p-3">
                                    <div className="mono text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-1.5">
                                      <MapPin className="h-3 w-3" /> Location
                                    </div>
                                    <div className="text-sm font-medium">{e.location}</div>
                                  </div>
                                )}
                                {e.confidence != null && (
                                  <div className="rounded-md border border-border bg-surface-1 p-3">
                                    <div className="mono text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-1.5">
                                      <Gauge className="h-3 w-3" /> Confidence
                                    </div>
                                    <div className={`text-sm font-semibold ${e.confidence >= 80 ? 'text-success' : e.confidence >= 60 ? 'text-warning' : 'text-muted-foreground'}`}>
                                      {e.confidence}%
                                    </div>
                                  </div>
                                )}
                              </div>
                              {e.description && (
                                <div className="mt-3 rounded-md border border-border bg-surface-1 p-3">
                                  <div className="mono text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-1.5">
                                    <FileSearch className="h-3 w-3" /> Full Description
                                  </div>
                                  <p className="text-sm text-foreground">{e.description}</p>
                                </div>
                              )}
                              <div className="mt-3 flex justify-end gap-2">
                                <Link to="/cases/$caseId" params={{ caseId: e.case_id }}>
                                  <Button size="sm" variant="outline" className="gap-1.5">
                                    <ChevronRight className="h-3.5 w-3.5" /> Open Case
                                  </Button>
                                </Link>
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
              </tbody>
            </table>
          </GlassCard>
        )}
      </div>

      {/* Event Details Dialog Overlay */}
      {expandedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
          <GlassCard className="w-full max-w-lg p-6 shadow-2xl relative border-primary/20 bg-surface-1" glow>
            {/* Close Button */}
            <button
              onClick={() => setExpandedId(null)}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition rounded p-1 hover:bg-surface-2"
              title="Close details"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Header */}
            <div className="flex items-start gap-3 pr-8 border-b border-border/40 pb-4 mb-4">
              <span className="text-xl mt-0.5">
                {expandedEvent.kind === "person" && "👤"}
                {expandedEvent.kind === "communication" && "✉️"}
                {expandedEvent.kind === "evidence" && "📁"}
                {expandedEvent.kind === "system" && "⚙️"}
                {expandedEvent.kind === "note" && "📝"}
                {expandedEvent.kind === "location" && "📍"}
              </span>
              <div>
                <h3 className="text-base font-bold text-foreground">{expandedEvent.title}</h3>
                <span className="inline-flex items-center gap-1.5 mt-1.5 px-2 py-0.5 rounded text-[9.5px] uppercase font-bold bg-primary/10 text-primary border border-primary/20">
                  {expandedEvent.kind}
                </span>
              </div>
            </div>

            {/* Meta Grid */}
            <div className="grid gap-3 md:grid-cols-2 text-xs">
              <div className="rounded border border-border bg-surface-2/40 p-2.5">
                <div className="mono text-[9px] uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-1">
                  <Calendar className="h-3 w-3" /> Timestamp
                </div>
                <div className="font-semibold text-foreground">{new Date(expandedEvent.ts).toLocaleString()}</div>
              </div>

              {expandedEvent.actor && (
                <div className="rounded border border-border bg-surface-2/40 p-2.5">
                  <div className="mono text-[9px] uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-1">
                    <User className="h-3 w-3" /> Actor / Subject
                  </div>
                  <div className="font-semibold text-foreground">{expandedEvent.actor}</div>
                </div>
              )}

              {expandedEvent.location && (
                <div className="rounded border border-border bg-surface-2/40 p-2.5">
                  <div className="mono text-[9px] uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-1">
                    <MapPin className="h-3 w-3" /> Location
                  </div>
                  <div className="font-semibold text-foreground">{expandedEvent.location}</div>
                </div>
              )}

              {expandedEvent.confidence != null && (
                <div className="rounded border border-border bg-surface-2/40 p-2.5">
                  <div className="mono text-[9px] uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-1">
                    <Gauge className="h-3 w-3" /> Confidence Score
                  </div>
                  <div className={`font-semibold ${expandedEvent.confidence >= 80 ? 'text-success' : expandedEvent.confidence >= 60 ? 'text-warning' : 'text-muted-foreground'}`}>
                    {expandedEvent.confidence}%
                  </div>
                </div>
              )}
            </div>

            {/* Description */}
            {expandedEvent.description && (
              <div className="mt-4 rounded border border-border bg-surface-2/30 p-3">
                <div className="mono text-[9px] uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-1.5">
                  <FileSearch className="h-3 w-3" /> Analysis Findings
                </div>
                <p className="text-xs text-foreground/90 leading-relaxed font-sans">{expandedEvent.description}</p>
              </div>
            )}

            {/* Actions */}
            <div className="mt-5 flex justify-end gap-2 border-t border-border/40 pt-4">
              <Button size="sm" variant="ghost" onClick={() => setExpandedId(null)}>
                Dismiss
              </Button>
              <Link to="/cases/$caseId" params={{ caseId: expandedEvent.case_id }}>
                <Button size="sm" className="gap-1 text-xs">
                  Open Case Details <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
