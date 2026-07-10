import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Loader2, HardDrive } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { bytes } from "@/lib/format";

export const Route = createFileRoute("/storage")({
  head: () => ({ meta: [{ title: "Storage · EVIDENCE OS" }] }),
  component: StoragePage,
});

const COLORS = [
  "oklch(0.78 0.14 210)",
  "oklch(0.72 0.18 295)",
  "oklch(0.72 0.16 155)",
  "oklch(0.78 0.16 75)",
  "oklch(0.62 0.22 25)",
];

function StoragePage() {
  const { data: storageData, isLoading } = useQuery({
    queryKey: ["storage-stats"],
    queryFn: async () => {
      const { data } = await supabase.from("evidence").select("kind, size").not("size", "is", null);

      if (!data) return null;

      const byKind: Record<string, number> = {};
      let total = 0;
      for (const row of data) {
        const kind = row.kind ?? "other";
        byKind[kind] = (byKind[kind] ?? 0) + (row.size ?? 0);
        total += row.size ?? 0;
      }

      return { byKind, total, count: data.length };
    },
    staleTime: 60_000,
  });

  const breakdown = storageData
    ? Object.entries(storageData.byKind)
        .sort(([, a], [, b]) => b - a)
        .map(([kind, size], i) => ({
          label: kind,
          value: size,
          color: COLORS[i % COLORS.length],
        }))
    : [];

  const totalBytes = storageData?.total ?? 0;
  const usedGB = (totalBytes / 1024 ** 3).toFixed(2);
  // Assume 50 GB quota
  const quotaGB = 50;

  return (
    <div>
      <PageHeader
        eyebrow="Infrastructure"
        title="Storage"
        description="Evidence bucket usage, retention, and archive tier breakdown by file type."
      />
      <div className="grid gap-4 p-6 lg:grid-cols-[360px_1fr]">
        <GlassCard className="p-5">
          <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
            Usage
          </div>
          {isLoading ? (
            <div className="flex items-center gap-2 mt-3 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : (
            <>
              <div className="mt-1 text-3xl font-semibold">
                {usedGB}{" "}
                <span className="text-sm font-normal text-muted-foreground">/ {quotaGB} GB</span>
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                {storageData?.count ?? 0} files stored
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-3">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${Math.min(100, (totalBytes / (quotaGB * 1024 ** 3)) * 100)}%`,
                    background: "var(--gradient-primary)",
                  }}
                />
              </div>
              <div className="mt-4 h-52">
                {breakdown.length > 0 ? (
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={breakdown}
                        dataKey="value"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={2}
                        stroke="none"
                      >
                        {breakdown.map((s) => (
                          <Cell key={s.label} fill={s.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <HardDrive className="h-8 w-8 text-muted-foreground" />
                  </div>
                )}
              </div>
            </>
          )}
        </GlassCard>

        <GlassCard className="p-5">
          <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
            Breakdown by file type
          </div>
          {isLoading ? (
            <div className="flex items-center gap-2 mt-3 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : breakdown.length === 0 ? (
            <div className="mt-4 text-sm text-muted-foreground">
              No evidence files with size data yet.
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              {breakdown.map((s) => (
                <div key={s.label}>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                      <span className="capitalize">{s.label}</span>
                    </div>
                    <div className="flex items-center gap-3 text-muted-foreground mono text-xs">
                      <span>{bytes(s.value)}</span>
                      <span>
                        {totalBytes > 0 ? ((s.value / totalBytes) * 100).toFixed(1) + "%" : "0%"}
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${totalBytes > 0 ? (s.value / totalBytes) * 100 : 0}%`,
                        background: s.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
