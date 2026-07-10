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
  MessageSquare,
  AlertCircle,
  Users,
  TrendingUp,
  Radio,
  ArrowRight,
  Upload,
  FileText,
  RefreshCcw,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { RelTime } from "@/components/shared/rel-time";
import { shortDate } from "@/lib/format";
import { toast } from "sonner";
import { pythonClient } from "@/lib/python-engine-client";

export const Route = createFileRoute("/communication")({
  head: () => ({ meta: [{ title: "Communication Intelligence · EVIDENCE OS" }] }),
  component: CommunicationPage,
});

type CommEvent = {
  id: string;
  case_id: string;
  sender: string;
  recipients: string[];
  channel: string;
  ts: string;
  message_text: string | null;
  evidence_id: string | null;
  created_at: string;
};

// Derive top communicators from a list of comm events
function topCommunicators(events: CommEvent[]) {
  const counts: Record<string, { sent: number; received: number }> = {};
  events.forEach((e) => {
    counts[e.sender] = counts[e.sender] ?? { sent: 0, received: 0 };
    counts[e.sender].sent++;
    e.recipients.forEach((r) => {
      counts[r] = counts[r] ?? { sent: 0, received: 0 };
      counts[r].received++;
    });
  });
  return Object.entries(counts)
    .map(([name, c]) => ({ name, total: c.sent + c.received, sent: c.sent, received: c.received }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);
}

// Build daily activity chart data
function dailyActivity(events: CommEvent[]) {
  const days: Record<string, number> = {};
  events.forEach((e) => {
    const d = e.ts.slice(0, 10);
    days[d] = (days[d] ?? 0) + 1;
  });
  return Object.entries(days)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date: shortDate(date + "T00:00:00Z"), count }));
}

// Detect spikes (>2x average)
function detectSpikes(events: CommEvent[]) {
  const daily = dailyActivity(events);
  if (daily.length < 3) return [];
  const avg = daily.reduce((s, d) => s + d.count, 0) / daily.length;
  return daily.filter((d) => d.count > avg * 2);
}

// Detect communication pairs
function commPairs(events: CommEvent[]) {
  const pairs: Record<string, number> = {};
  events.forEach((e) => {
    e.recipients.forEach((r) => {
      const key = [e.sender, r].sort().join(" ↔ ");
      pairs[key] = (pairs[key] ?? 0) + 1;
    });
  });
  return Object.entries(pairs)
    .map(([pair, count]) => ({ pair, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
}

import { type CommunicationAnalysisResponse } from "@/lib/python-engine-client";

function CommunicationPage() {
  const [caseFilter, setCaseFilter] = useState<string>("all");
  const [analyzing, setAnalyzing] = useState(false);
  const [networkData, setNetworkData] = useState<CommunicationAnalysisResponse | null>(null);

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

  // Query communication_events table (created by our migration)
  const {
    data: events = [] as CommEvent[],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["comm-events", caseFilter],
    queryFn: async () => {
      // Setup extended database type safety for newly created communication_events table
      const client = supabase as unknown as import("@supabase/supabase-js").SupabaseClient<{
        public: {
          Tables: {
            communication_events: {
              Row: CommEvent;
            };
          };
        };
      }>;
      let q = client
        .from("communication_events")
        .select("*")
        .order("ts", { ascending: false })
        .limit(2000);
      if (caseFilter !== "all") q = q.eq("case_id", caseFilter);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });

  const handleRunNetworkAnalysis = async () => {
    if (caseFilter === "all") return;
    setAnalyzing(true);
    const toastId = toast.loading("Running community detection and network calculations...");
    try {
      const res = await pythonClient.analyzeCommunication(caseFilter);
      setNetworkData(res);
      toast.success("Network modularity analysis completed.", { id: toastId });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      toast.error(`Network analysis failed: ${errMsg}`, { id: toastId });
    } finally {
      setAnalyzing(false);
    }
  };

  const top = useMemo(() => topCommunicators(events), [events]);
  const daily = useMemo(() => dailyActivity(events), [events]);
  const spikes = useMemo(() => detectSpikes(events), [events]);
  const pairs = useMemo(() => commPairs(events), [events]);
  const channels = useMemo(() => {
    const c: Record<string, number> = {};
    events.forEach((e) => {
      c[e.channel] = (c[e.channel] ?? 0) + 1;
    });
    return Object.entries(c).sort(([, a], [, b]) => b - a);
  }, [events]);

  return (
    <div>
      <PageHeader
        eyebrow="Communication Intelligence"
        title="Communication analysis"
        description="Analyse message flows, detect communication spikes, map sender-recipient networks, and surface anomalies."
        actions={
          <Link to="/evidence">
            <Button size="sm" variant="outline">
              <Upload className="mr-1.5 h-4 w-4" /> Import communication evidence
            </Button>
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
        <Select value={caseFilter} onValueChange={setCaseFilter}>
          <SelectTrigger className="h-8 w-52">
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

        {caseFilter !== "all" && events.length > 0 && (
          <Button
            size="sm"
            variant="outline"
            onClick={handleRunNetworkAnalysis}
            disabled={analyzing}
            className="gap-1.5 h-8 bg-surface-2 hover:bg-surface-3 text-[11px]"
          >
            <RefreshCcw className={`h-3.5 w-3.5 ${analyzing ? "animate-spin" : ""}`} />
            Analyze Network Communities
          </Button>
        )}

        <span className="ml-auto mono text-[11px] text-muted-foreground">
          {isLoading ? "loading…" : `${events.length} messages`}
        </span>
      </div>

      <div className="p-6 space-y-6">
        {isLoading && (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Analysing communication data…
          </div>
        )}

        {error && (
          <GlassCard className="p-6 text-center">
            <AlertCircle className="mx-auto h-5 w-5 text-destructive mb-2" />
            <p className="text-sm text-destructive">{(error as Error).message}</p>
          </GlassCard>
        )}

        {!isLoading && events.length === 0 && (
          <GlassCard className="p-12 text-center">
            <MessageSquare className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
            <h3 className="text-base font-semibold">No communication data</h3>
            <p className="mt-1 max-w-md mx-auto text-sm text-muted-foreground">
              Upload email exports, chat logs, or CSV message data as evidence. The system will
              parse them into structured communication events automatically.
            </p>
            <div className="mt-4 rounded-md border border-border bg-surface-1 p-4 text-left max-w-sm mx-auto">
              <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground mb-2">
                Supported formats
              </div>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• CSV: sender, recipient, timestamp, message, channel</li>
                <li>• JSON: array of message objects</li>
                <li>• Email (.eml) uploads with headers parsed</li>
                <li>• WhatsApp exported text files</li>
              </ul>
            </div>
          </GlassCard>
        )}

        {!isLoading && events.length > 0 && (
          <>
            {/* Stats row */}
            <div className="grid gap-3 md:grid-cols-4">
              {[
                { label: "Messages", value: events.length, icon: MessageSquare },
                {
                  label: "Unique senders",
                  value: new Set(events.map((e) => e.sender)).size,
                  icon: Users,
                },
                {
                  label: "Channels",
                  value: new Set(events.map((e) => e.channel)).size,
                  icon: Radio,
                },
                { label: "Spike days", value: spikes.length, icon: TrendingUp },
              ].map((s) => (
                <GlassCard key={s.label} className="p-4">
                  <div className="flex items-center gap-2">
                    <s.icon className="h-4 w-4 text-muted-foreground" />
                    <span className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                      {s.label}
                    </span>
                  </div>
                  <div className="mono mt-1 text-2xl font-semibold">{s.value}</div>
                </GlassCard>
              ))}
            </div>

            {/* Activity chart */}
            {daily.length > 1 && (
              <GlassCard className="p-4" glow>
                <div className="mono mb-4 text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  Message volume over time
                </div>
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={daily}>
                    <defs>
                      <linearGradient id="commGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="oklch(0.78 0.14 210)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="oklch(0.78 0.14 210)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 0.06)" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: "oklch(0.65 0.02 260)" }} />
                    <YAxis tick={{ fontSize: 10, fill: "oklch(0.65 0.02 260)" }} />
                    <Tooltip
                      contentStyle={{
                        background: "oklch(0.15 0.02 260)",
                        border: "1px solid oklch(0.3 0.02 260)",
                        borderRadius: 6,
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      stroke="oklch(0.78 0.14 210)"
                      fill="url(#commGrad)"
                      strokeWidth={2}
                      name="Messages"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </GlassCard>
            )}

            {/* Spikes + Pairs + Top + Channels */}
            <div className="grid gap-4 lg:grid-cols-2">
              {/* Spikes */}
              {spikes.length > 0 && (
                <GlassCard className="p-4">
                  <div className="mono mb-3 text-[10.5px] uppercase tracking-wider text-warning flex items-center gap-1.5">
                    <TrendingUp className="h-3 w-3" /> Communication spikes detected
                  </div>
                  <div className="space-y-2">
                    {spikes.map((s) => (
                      <div
                        key={s.date}
                        className="flex items-center justify-between rounded-md border border-warning/20 bg-warning/5 px-3 py-2"
                      >
                        <span className="text-sm">{s.date}</span>
                        <span className="mono text-sm font-semibold text-warning">
                          {s.count} messages
                        </span>
                      </div>
                    ))}
                  </div>
                </GlassCard>
              )}

              {/* Top communicators */}
              <GlassCard className="p-4">
                <div className="mono mb-3 text-[10.5px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Users className="h-3 w-3" /> Top communicators
                </div>
                <div className="space-y-2">
                  {top.map((p, i) => (
                    <div key={p.name} className="flex items-center gap-3">
                      <span className="mono text-[10px] w-4 text-muted-foreground">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium truncate">{p.name}</span>
                          <span className="mono text-xs text-muted-foreground">{p.total}</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3">
                          <div
                            className="h-full"
                            style={{
                              width: `${(p.total / top[0].total) * 100}%`,
                              background: "var(--gradient-primary)",
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>

              {/* Communication pairs */}
              <GlassCard className="p-4">
                <div className="mono mb-3 text-[10.5px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <ArrowRight className="h-3 w-3" /> Top relationships
                </div>
                <div className="space-y-1.5">
                  {pairs.map((p) => (
                    <div
                      key={p.pair}
                      className="flex items-center justify-between rounded-md border border-border bg-surface-1/60 px-3 py-2"
                    >
                      <span className="text-sm">{p.pair}</span>
                      <span className="mono text-xs text-muted-foreground">{p.count}</span>
                    </div>
                  ))}
                </div>
              </GlassCard>

              {/* Channels */}
              <GlassCard className="p-4">
                <div className="mono mb-3 text-[10.5px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Radio className="h-3 w-3" /> Channels
                </div>
                <div className="space-y-2">
                  {channels.map(([ch, count]) => (
                    <div key={ch} className="flex items-center gap-3">
                      <span className="mono text-xs text-muted-foreground w-20 uppercase truncate">
                        {ch}
                      </span>
                      <div className="flex-1">
                        <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
                          <div
                            className="h-full"
                            style={{
                              width: `${(count / events.length) * 100}%`,
                              background: "oklch(0.72 0.18 295)",
                            }}
                          />
                        </div>
                      </div>
                      <span className="mono text-xs text-muted-foreground w-8 text-right">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </div>

            {/* Network Modularity Communities */}
            {networkData && networkData.communities && networkData.communities.length > 0 && (
              <GlassCard className="p-4 border-l-4 border-l-primary" glow>
                <div className="mono mb-3 text-[10.5px] uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Users className="h-4 w-4" /> Detected Network Communities (
                  {networkData.community_count})
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {networkData.communities.map((comm: string[], i: number) => (
                    <div key={i} className="p-3 rounded border border-border bg-surface-2/40">
                      <div className="font-semibold text-xs mb-2 text-primary">
                        Community Cluster #{i + 1}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {comm.map((member) => (
                          <span
                            key={member}
                            className="px-2 py-0.5 rounded bg-surface-3 text-[10.5px] font-medium text-foreground"
                          >
                            {member}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>
            )}

            {/* Message log */}
            <GlassCard className="overflow-hidden">
              <div className="border-b border-border px-4 py-2.5 mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                Message log (last {Math.min(events.length, 50)})
              </div>
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-surface-1/60">
                  <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3 text-left font-medium">Timestamp</th>
                    <th className="px-4 py-3 text-left font-medium">Sender</th>
                    <th className="px-4 py-3 text-left font-medium">Recipients</th>
                    <th className="px-4 py-3 text-left font-medium">Channel</th>
                    <th className="px-4 py-3 text-left font-medium">Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {events.slice(0, 50).map((e) => (
                    <tr key={e.id} className="hover:bg-surface-1/60 transition">
                      <td className="mono px-4 py-2.5 text-[10.5px] text-muted-foreground whitespace-nowrap">
                        <RelTime iso={e.ts} />
                      </td>
                      <td className="px-4 py-2.5 font-medium text-xs">{e.sender}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">
                        {e.recipients.join(", ")}
                      </td>
                      <td className="mono px-4 py-2.5 text-[10.5px] uppercase tracking-wider text-muted-foreground">
                        {e.channel}
                      </td>
                      <td className="px-4 py-2.5 text-xs max-w-[320px]">
                        <div className="truncate text-muted-foreground">
                          {e.message_text ?? "—"}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </GlassCard>
          </>
        )}
      </div>
    </div>
  );
}
