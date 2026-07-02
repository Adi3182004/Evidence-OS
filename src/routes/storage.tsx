import { createFileRoute } from "@tanstack/react-router";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { storageStats } from "@/lib/mock-data";

export const Route = createFileRoute("/storage")({
  head: () => ({ meta: [{ title: "Storage · EVIDENCE OS" }] }),
  component: () => (
    <div>
      <PageHeader eyebrow="Infrastructure" title="Storage" description="Evidence bucket usage, retention, and archive tier." />
      <div className="grid gap-4 p-6 lg:grid-cols-[400px_1fr]">
        <GlassCard className="p-5">
          <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">Usage</div>
          <div className="mt-1 text-3xl font-semibold">{storageStats.usedGb} <span className="text-sm font-normal text-muted-foreground">/ {storageStats.totalGb} GB</span></div>
          <div className="mt-4 h-52">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={storageStats.breakdown} dataKey="value" innerRadius={60} outerRadius={90} paddingAngle={2} stroke="none">
                  {storageStats.breakdown.map((s) => <Cell key={s.label} fill={s.color as string} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
        <GlassCard className="p-5">
          <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">Breakdown</div>
          <div className="mt-3 space-y-2.5">
            {storageStats.breakdown.map((s) => (
              <div key={s.label}>
                <div className="flex items-center justify-between text-sm">
                  <span>{s.label}</span>
                  <span className="mono text-muted-foreground">{s.value} GB</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3">
                  <div className="h-full" style={{ width: `${(s.value / storageStats.totalGb) * 100}%`, background: s.color as string }} />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  ),
});
