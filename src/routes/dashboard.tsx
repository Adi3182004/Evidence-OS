import { RelTime } from "@/components/shared/rel-time";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity, AlertTriangle, ArrowUpRight, Boxes, Cpu, Database, FileSearch,
  FolderKanban, HardDrive, Pin, Server, ShieldAlert, Users,
} from "lucide-react";
import {
  AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, CartesianGrid, BarChart, Bar,
} from "recharts";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard, StatCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { CaseStatusBadge, PriorityBadge, ProcessingBadge } from "@/components/shared/badges";
import { Avatar } from "@/components/shared/avatar";
import {
  cases, evidenceFiles, notifications, activity, storageStats, processingActivity, riskHeatmap, users,
} from "@/lib/mock-data";
import { relTime, bytes } from "@/lib/format";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard · EVIDENCE OS" }, { name: "description", content: "Command center for active investigations, processing queue, and evidence intelligence." }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const active = cases.filter((c) => c.status === "active").length;
  const critical = cases.filter((c) => c.priority === "critical").length;
  const processing = evidenceFiles.filter((f) => f.processing === "processing").length;
  const queued = evidenceFiles.filter((f) => f.processing === "queued").length;

  return (
    <div>
      <PageHeader
        eyebrow="Command Center"
        title="Investigation Overview"
        description="A live view of case load, evidence pipeline, and analyst signal — updated in real time."
        actions={
          <>
            <Button variant="outline" size="sm" asChild><Link to="/reports">Generate report</Link></Button>
            <Button size="sm" asChild><Link to="/cases">+ New investigation</Link></Button>
          </>
        }
      />

      <div className="grid gap-4 p-6 lg:grid-cols-4">
        <StatCard label="Active cases" value={active} delta="+2 this week" icon={<FolderKanban className="h-5 w-5" />} />
        <StatCard label="Critical priority" value={critical} delta="+1 today" icon={<ShieldAlert className="h-5 w-5" />} />
        <StatCard label="Files processing" value={processing} delta={`${queued} queued`} icon={<Cpu className="h-5 w-5" />} />
        <StatCard label="Team on-shift" value={users.length} delta="all clear" icon={<Users className="h-5 w-5" />} />
      </div>

      <div className="grid gap-4 px-6 lg:grid-cols-3">
        <GlassCard className="lg:col-span-2 p-5" glow>
          <div className="flex items-baseline justify-between">
            <div>
              <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Evidence pipeline · last 14 days</div>
              <h3 className="mt-1 text-lg font-semibold">Processing throughput</h3>
            </div>
            <div className="mono text-xs text-muted-foreground">files / day</div>
          </div>
          <div className="mt-4 h-56">
            <ResponsiveContainer>
              <AreaChart data={processingActivity}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.78 0.14 210)" stopOpacity={0.6} />
                    <stop offset="100%" stopColor="oklch(0.78 0.14 210)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="oklch(1 0 0 / 0.05)" vertical={false} />
                <XAxis dataKey="day" stroke="oklch(0.68 0.02 260)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="oklch(0.68 0.02 260)" fontSize={11} tickLine={false} axisLine={false} width={30} />
                <Tooltip contentStyle={{ background: "oklch(0.2 0.024 260)", border: "1px solid oklch(1 0 0 / 0.12)", borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="processed" stroke="oklch(0.78 0.14 210)" strokeWidth={2} fill="url(#g1)" />
                <Area type="monotone" dataKey="failed" stroke="oklch(0.62 0.22 25)" strokeWidth={1.5} fill="transparent" strokeDasharray="4 3" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Storage</div>
              <h3 className="mt-1 text-lg font-semibold">{storageStats.usedGb} <span className="text-sm font-normal text-muted-foreground">/ {storageStats.totalGb} GB</span></h3>
            </div>
            <HardDrive className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="mt-3 h-40">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={storageStats.breakdown} dataKey="value" innerRadius={42} outerRadius={64} paddingAngle={2} stroke="none">
                  {storageStats.breakdown.map((s) => <Cell key={s.label} fill={s.color as string} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5">
            {storageStats.breakdown.map((s) => (
              <div key={s.label} className="flex items-center gap-2 text-xs">
                <span className="h-2 w-2 rounded-sm" style={{ background: s.color as string }} />
                <span className="flex-1 text-muted-foreground">{s.label}</span>
                <span className="mono">{s.value} GB</span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      <div className="grid gap-4 px-6 py-4 lg:grid-cols-3">
        <GlassCard className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Pinned</div>
              <h3 className="mt-1 text-lg font-semibold">Priority investigations</h3>
            </div>
            <Button size="sm" variant="ghost" asChild><Link to="/cases">View all <ArrowUpRight className="ml-1 h-3.5 w-3.5" /></Link></Button>
          </div>
          <div className="mt-4 space-y-2">
            {cases.filter((c) => c.pinned || c.priority === "critical" || c.priority === "high").slice(0, 4).map((c) => (
              <Link key={c.id} to="/cases/$caseId" params={{ caseId: c.id }} className="group flex items-center gap-4 rounded-lg border border-border bg-surface-1/60 p-4 transition hover:border-border-strong hover:bg-surface-2/70">
                <Pin className="h-4 w-4 text-primary/70" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="mono text-[11px] text-muted-foreground">{c.code}</span>
                    <PriorityBadge value={c.priority} />
                    <CaseStatusBadge value={c.status} />
                  </div>
                  <div className="mt-1 truncate text-sm font-medium">{c.title}</div>
                  <div className="mt-0.5 truncate text-xs text-muted-foreground">{c.description}</div>
                </div>
                <div className="hidden shrink-0 items-center gap-4 md:flex">
                  <MiniStat label="Evidence" value={c.evidenceCount} />
                  <MiniStat label="Timeline" value={c.timelineEvents} />
                  <MiniStat label="Risk" value={`${c.risk}`} />
                  <div className="flex -space-x-2">
                    {c.team.slice(0, 3).map((u) => <Avatar key={u.id} initials={u.initials} color={u.avatarColor} size={24} className="ring-2 ring-surface-1" />)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Live queue</div>
          <h3 className="mt-1 text-lg font-semibold">AI processing</h3>
          <div className="mt-4 space-y-3">
            {evidenceFiles.filter((f) => ["processing","queued","failed"].includes(f.processing)).slice(0, 5).map((f) => (
              <div key={f.id} className="text-xs">
                <div className="flex items-center gap-2">
                  <span className="truncate mono flex-1 text-foreground">{f.name}</span>
                  <ProcessingBadge value={f.processing} />
                </div>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-3">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${f.progress}%`,
                      background: f.processing === "failed" ? "oklch(0.62 0.22 25)" : "var(--gradient-primary)",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <Button variant="outline" size="sm" className="mt-4 w-full" asChild>
            <Link to="/queue"><Boxes className="mr-2 h-3.5 w-3.5" /> Open queue</Link>
          </Button>
        </GlassCard>
      </div>

      <div className="grid gap-4 px-6 pb-6 lg:grid-cols-3">
        <GlassCard className="p-5">
          <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Activity feed</div>
          <h3 className="mt-1 text-lg font-semibold">Recent activity</h3>
          <div className="mt-4 space-y-3">
            {activity.slice(0, 6).map((a) => (
              <div key={a.id} className="flex items-start gap-3 text-sm">
                <Activity className="mt-0.5 h-3.5 w-3.5 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <div className="truncate"><span className="font-medium">{a.actor}</span> <span className="text-muted-foreground">{a.verb}</span> <span className="font-medium">{a.target}</span></div>
                  <div className="mono text-[11px] text-muted-foreground"><RelTime iso={a.ts}/></div>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Signal density</div>
          <h3 className="mt-1 text-lg font-semibold">Risk heatmap · 7d × 24h</h3>
          <div className="mt-4 grid grid-cols-24 gap-0.5" style={{ gridTemplateColumns: "repeat(24, minmax(0, 1fr))" }}>
            {riskHeatmap.flat().map((v, i) => (
              <div key={i} className="aspect-square rounded-[2px]" style={{ background: `oklch(0.78 0.14 210 / ${(v / 100) * 0.9})` }} />
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between text-[10px] text-muted-foreground">
            <span>lower</span>
            <div className="mx-2 h-1.5 flex-1 rounded-full" style={{ background: "linear-gradient(90deg, oklch(0.78 0.14 210 / 0.1), oklch(0.78 0.14 210))" }} />
            <span>higher</span>
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">System</div>
          <h3 className="mt-1 text-lg font-semibold">Platform status</h3>
          <div className="mt-4 space-y-3 text-sm">
            {[
              { label: "OCR service", icon: FileSearch, ok: true, note: "72ms p95" },
              { label: "Vision service", icon: Server, ok: true, note: "operational" },
              { label: "Transcription", icon: Cpu, ok: true, note: "3 jobs" },
              { label: "Graph engine", icon: Database, ok: true, note: "sync" },
              { label: "Ingest region EU-1", icon: AlertTriangle, ok: false, note: "degraded" },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-3">
                <s.icon className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="flex-1 truncate">{s.label}</span>
                <span className={`mono text-[11px] ${s.ok ? "text-success" : "text-warning"}`}>{s.note}</span>
                <span className={`h-1.5 w-1.5 rounded-full ${s.ok ? "bg-success" : "bg-warning"}`} />
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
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
