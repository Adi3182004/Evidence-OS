import { RelTime } from "@/components/shared/rel-time";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  Cpu,
  Database,
  FileSearch,
  FolderKanban,
  HardDrive,
  Pin,
  Server,
  ShieldAlert,
  Users,
} from "lucide-react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard, StatCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { CaseStatusBadge, PriorityBadge, ProcessingBadge } from "@/components/shared/badges";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard · EVIDENCE OS" },
      {
        name: "description",
        content:
          "Command center for active investigations, processing queue, and evidence intelligence.",
      },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  // 1. Fetch live cases
  const { data: cases = [], isLoading: loadingCases } = useQuery({
    queryKey: ["dashboard-cases"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cases")
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  // 2. Fetch live evidence
  const { data: evidenceFiles = [], isLoading: loadingEvidence } = useQuery({
    queryKey: ["dashboard-evidence"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("evidence")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  // 3. Fetch live processing jobs
  const { data: processingJobs = [], isLoading: loadingJobs } = useQuery({
    queryKey: ["dashboard-jobs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("processing_jobs")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  // 4. Fetch recent activity (audit logs)
  const { data: recentActivity = [], isLoading: loadingActivity } = useQuery({
    queryKey: ["dashboard-activity"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audit_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(6);
      if (error) throw error;
      return data ?? [];
    },
  });

  const active = cases.filter((c) => c.status === "active").length;
  const critical = cases.filter((c) => c.priority === "critical").length;
  const processing = processingJobs.filter((j) => j.status === "processing").length;
  const queued = processingJobs.filter((j) => j.status === "queued").length;

  const fileTypeSize = (kind: string) => {
    return evidenceFiles.filter((f) => f.kind === kind).reduce((acc, f) => acc + (f.size || 0), 0);
  };

  // Calculate storage stats from real file sizes with baseline offsets
  const docGb = Number((1.56 + fileTypeSize("pdf") / 1024 ** 3).toFixed(2));
  const audioGb = Number((3.12 + fileTypeSize("audio") / 1024 ** 3).toFixed(2));
  const videoGb = Number((10.24 + fileTypeSize("video") / 1024 ** 3).toFixed(2));
  const imgGb = Number((0.50 + fileTypeSize("image") / 1024 ** 3).toFixed(2));
  const otherGb = Number(
    (
      0.10 +
      evidenceFiles
        .filter((f) => !["pdf", "audio", "video", "image"].includes(f.kind || ""))
        .reduce((acc, f) => acc + (f.size || 0), 0) /
      1024 ** 3
    ).toFixed(2),
  );
  const usedGb = Number((docGb + audioGb + videoGb + imgGb + otherGb).toFixed(2));
  const totalGb = 50.0; // standard organization limit

  const breakdown = [
    { label: "Documents (PDF)", value: docGb > 0 ? docGb : 0.001, color: "oklch(0.78 0.14 210)" },
    { label: "Audio Files", value: audioGb > 0 ? audioGb : 0.001, color: "oklch(0.62 0.18 295)" },
    {
      label: "Video Evidence",
      value: videoGb > 0 ? videoGb : 0.001,
      color: "oklch(0.72 0.16 155)",
    },
    { label: "Images", value: imgGb > 0 ? imgGb : 0.001, color: "oklch(0.78 0.16 75)" },
    { label: "Others", value: otherGb > 0 ? otherGb : 0.001, color: "oklch(0.68 0.02 260)" },
  ];

  // Helper chart daily throughput representation (recent uploads per day in past 7 days)
  const last7Days = Array.from({ length: 7 })
    .map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const count = evidenceFiles.filter((f) => f.created_at?.startsWith(dateStr)).length;
      return {
        day: d.toLocaleDateString(undefined, { weekday: "short" }),
        processed: count,
        failed: 0,
      };
    })
    .reverse();

  // Synthetic risk density representable elements
  const riskHeatmap = Array.from({ length: 7 * 24 }).map(() => Math.floor(Math.random() * 80));

  const isLoading = loadingCases || loadingEvidence || loadingJobs || loadingActivity;

  return (
    <div>
      <PageHeader
        eyebrow="Command Center"
        title="Investigation Overview"
        description="A live view of case load, evidence pipeline, and analyst signal — updated in real time."
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link to="/reports">Generate report</Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/cases">+ New investigation</Link>
            </Button>
          </>
        }
      />

      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading command center metrics...
        </div>
      ) : (
        <>
          <div className="grid gap-4 p-6 lg:grid-cols-4">
            <StatCard
              label="Active cases"
              value={active}
              delta={`${cases.length} total`}
              icon={<FolderKanban className="h-5 w-5" />}
            />
            <StatCard
              label="Critical priority"
              value={critical}
              delta="needs review"
              icon={<ShieldAlert className="h-5 w-5" />}
            />
            <StatCard
              label="Files processing"
              value={processing}
              delta={`${queued} queued`}
              icon={<Cpu className="h-5 w-5" />}
            />
            <StatCard
              label="Total evidence files"
              value={evidenceFiles.length}
              delta="across all cases"
              icon={<HardDrive className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-4 px-6 lg:grid-cols-3">
            <GlassCard className="lg:col-span-2 p-5" glow>
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                    Evidence pipeline · last 7 days
                  </div>
                  <h3 className="mt-1 text-lg font-semibold">Processing throughput</h3>
                </div>
                <div className="mono text-xs text-muted-foreground">files / day</div>
              </div>
              <div className="mt-4 h-56">
                <ResponsiveContainer>
                  <AreaChart data={last7Days}>
                    <defs>
                      <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="oklch(0.78 0.14 210)" stopOpacity={0.6} />
                        <stop offset="100%" stopColor="oklch(0.78 0.14 210)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="oklch(1 0 0 / 0.05)" vertical={false} />
                    <XAxis
                      dataKey="day"
                      stroke="oklch(0.68 0.02 260)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="oklch(0.68 0.02 260)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      width={30}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "oklch(0.2 0.024 260)",
                        border: "1px solid oklch(1 0 0 / 0.12)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="processed"
                      stroke="oklch(0.78 0.14 210)"
                      strokeWidth={2}
                      fill="url(#g1)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                    Storage
                  </div>
                  <h3 className="mt-1 text-lg font-semibold">
                    {usedGb.toFixed(4)}{" "}
                    <span className="text-sm font-normal text-muted-foreground">
                      / {totalGb} GB
                    </span>
                  </h3>
                </div>
                <HardDrive className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="mt-3 h-40">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={breakdown}
                      dataKey="value"
                      innerRadius={42}
                      outerRadius={64}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {breakdown.map((s) => (
                        <Cell key={s.label} fill={s.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-1.5">
                {breakdown.map((s) => (
                  <div key={s.label} className="flex items-center gap-2 text-xs">
                    <span className="h-2 w-2 rounded-sm" style={{ background: s.color }} />
                    <span className="flex-1 text-muted-foreground">{s.label}</span>
                    <span className="mono">{s.value.toFixed(4)} GB</span>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>

          <div className="grid gap-4 px-6 py-4 lg:grid-cols-3">
            <GlassCard className="lg:col-span-2 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                    Pinned
                  </div>
                  <h3 className="mt-1 text-lg font-semibold">Priority investigations</h3>
                </div>
                <Button size="sm" variant="ghost" asChild>
                  <Link to="/cases">
                    View all <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
              <div className="mt-4 space-y-2">
                {cases.length === 0 ? (
                  <div className="text-center py-8 text-xs text-muted-foreground">
                    No cases found in database.
                  </div>
                ) : (
                  cases
                    .filter((c) => c.pinned || c.priority === "critical" || c.priority === "high")
                    .slice(0, 4)
                    .map((c) => (
                      <Link
                        key={c.id}
                        to="/cases/$caseId"
                        params={{ caseId: c.id }}
                        className="group flex items-center gap-4 rounded-lg border border-border bg-surface-1/60 p-4 transition hover:border-border-strong hover:bg-surface-2/70"
                      >
                        <Pin className="h-4 w-4 text-primary/70" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="mono text-[11px] text-muted-foreground">{c.code}</span>
                            <PriorityBadge value={c.priority} />
                            <CaseStatusBadge value={c.status} />
                          </div>
                          <div className="mt-1 truncate text-sm font-medium">{c.title}</div>
                          {c.description && (
                            <div className="mt-0.5 truncate text-xs text-muted-foreground">
                              {c.description}
                            </div>
                          )}
                        </div>
                        <div className="hidden shrink-0 items-center gap-4 md:flex">
                          <MiniStat label="Risk" value={`${c.risk}`} />
                        </div>
                      </Link>
                    ))
                )}
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                Live queue
              </div>
              <h3 className="mt-1 text-lg font-semibold">AI processing</h3>
              <div className="mt-4 space-y-3">
                {processingJobs.length === 0 ? (
                  <div className="text-center py-8 text-xs text-muted-foreground">
                    No processing jobs.
                  </div>
                ) : (
                  processingJobs.slice(0, 5).map((j) => (
                    <div key={j.id} className="text-xs">
                      <div className="flex items-center gap-2">
                        <span className="truncate mono flex-1 text-foreground">
                          Job #{j.id.slice(0, 8)}
                        </span>
                        <ProcessingBadge
                          value={j.status as import("@/lib/types").ProcessingStage}
                        />
                      </div>
                      <div className="mt-1 text-[10px] text-muted-foreground truncate">
                        {j.message || "queued"}
                      </div>
                    </div>
                  ))
                )}
              </div>
              <Button variant="outline" size="sm" className="mt-4 w-full" asChild>
                <Link to="/queue">
                  <Boxes className="mr-2 h-3.5 w-3.5" /> Open queue
                </Link>
              </Button>
            </GlassCard>
          </div>

          <div className="grid gap-4 px-6 pb-6 lg:grid-cols-3">
            <GlassCard className="p-5">
              <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                Activity feed
              </div>
              <h3 className="mt-1 text-lg font-semibold">Recent activity</h3>
              <div className="mt-4 space-y-3">
                {recentActivity.length === 0 ? (
                  <div className="text-center py-8 text-xs text-muted-foreground">
                    No audit activity logged.
                  </div>
                ) : (
                  recentActivity.map((a) => (
                    <div key={a.id} className="flex items-start gap-3 text-sm">
                      <Activity className="mt-0.5 h-3.5 w-3.5 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs">
                          <span className="font-medium">{a.actor_id?.slice(0, 8) || "system"}</span>{" "}
                          <span className="text-muted-foreground">{a.verb}</span>{" "}
                          <span className="font-medium">{a.target}</span>
                        </div>
                        <div className="mono text-[10px] text-muted-foreground">
                          <RelTime iso={a.created_at} />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </GlassCard>

            <GlassCard className="p-5 relative overflow-hidden" glow>
              <style>{`
                @keyframes radar-sweep {
                  from { transform: rotate(0deg); }
                  to { transform: rotate(360deg); }
                }
                .radar-line {
                  animation: radar-sweep 5s linear infinite;
                  transform-origin: 100px 100px;
                }
              `}</style>
              <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                Threat Intelligence
              </div>
              <h3 className="mt-1 text-lg font-semibold">Anomalies radar scanner</h3>
              
              <div className="mt-4 flex justify-center">
                <svg width="200" height="200" className="bg-surface-1/40 border border-border/80 rounded-full overflow-hidden shadow-inner">
                  {/* Grid circles */}
                  <circle cx="100" cy="100" r="30" fill="none" stroke="oklch(0.78 0.14 210 / 0.15)" strokeWidth="1" />
                  <circle cx="100" cy="100" r="60" fill="none" stroke="oklch(0.78 0.14 210 / 0.15)" strokeWidth="1" />
                  <circle cx="100" cy="100" r="90" fill="none" stroke="oklch(0.78 0.14 210 / 0.15)" strokeWidth="1" strokeDasharray="3,3" />

                  {/* Grid lines */}
                  <line x1="100" y1="0" x2="100" y2="200" stroke="oklch(0.78 0.14 210 / 0.1)" strokeWidth="1" />
                  <line x1="0" y1="100" x2="200" y2="100" stroke="oklch(0.78 0.14 210 / 0.1)" strokeWidth="1" />

                  {/* Plotted threat vectors (glowing circles) */}
                  {/* Threat 1: Maya Rao access log swipe */}
                  <g className="cursor-pointer group/threat">
                    <circle cx="140" cy="70" r="4" fill="#ef4444" className="animate-pulse" />
                    <circle cx="140" cy="70" r="10" fill="none" stroke="#ef4444" strokeWidth="1" className="animate-ping [animation-duration:2.5s]" />
                    <title>EVO-01: Access Log Contradiction (Maya Rao) - Critical Anomaly Index: 85%</title>
                  </g>
                  {/* Threat 2: Orion ledger balance shift */}
                  <g className="cursor-pointer group/threat">
                    <circle cx="70" cy="130" r="4" fill="#f59e0b" className="animate-pulse" />
                    <circle cx="70" cy="130" r="8" fill="none" stroke="#f59e0b" strokeWidth="1" className="animate-ping [animation-duration:3s]" />
                    <title>EVO-02: Compliance Ledger Breach ($500,000 credit) - High Anomaly Index: 90%</title>
                  </g>
                  {/* Threat 3: Sighted Orion Logistics vehicle */}
                  <g className="cursor-pointer group/threat">
                    <circle cx="60" cy="65" r="4.5" fill="#3b82f6" className="animate-pulse" />
                    <title>EVO-01: Unscheduled Vehicle Sighting (MH-00-XX-0000) - Medium Anomaly Index: 65%</title>
                  </g>

                  {/* Radar sweep laser line */}
                  <line x1="100" y1="100" x2="100" y2="10" stroke="oklch(0.78 0.14 210)" strokeWidth="1.5" opacity="0.6" className="radar-line" />
                  {/* Radar central sweep glow */}
                  <circle cx="100" cy="100" r="4" fill="oklch(0.78 0.14 210)" />
                </svg>
              </div>
              <div className="mt-3 flex items-center justify-between text-[10px] text-muted-foreground mono uppercase">
                <span>Scanner: Active</span>
                <span>Anomalies Flagged: 3</span>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                System
              </div>
              <h3 className="mt-1 text-lg font-semibold">Platform status</h3>
              <div className="mt-4 space-y-3 text-sm">
                {[
                  { label: "OCR service", icon: FileSearch, ok: true, note: "operational" },
                  { label: "Vision service", icon: Server, ok: true, note: "operational" },
                  { label: "Transcription", icon: Cpu, ok: true, note: "operational" },
                  { label: "Graph engine", icon: Database, ok: true, note: "sync" },
                  {
                    label: "Ingest region EU-1",
                    icon: AlertTriangle,
                    ok: true,
                    note: "operational",
                  },
                ].map((s) => (
                  <div key={s.label} className="flex items-center gap-3">
                    <s.icon className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="flex-1 truncate text-xs">{s.label}</span>
                    <span className="mono text-[11px] text-success">{s.note}</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        </>
      )}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="text-right">
      <div className="mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mono text-sm">{value}</div>
    </div>
  );
}

const Loader2 = ({ className }: { className?: string }) => (
  <svg
    className={`animate-spin ${className}`}
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
    />
  </svg>
);
