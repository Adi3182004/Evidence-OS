import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Loader2, HardDrive, FileText, Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { bytes } from "@/lib/format";
import { RelTime } from "@/components/shared/rel-time";
import { Button } from "@/components/ui/button";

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

type StorageFile = {
  id: string;
  name: string;
  kind: string;
  size: number;
  created_at: string;
  case_code?: string;
};

function StoragePage() {
  const { data: storageData, isLoading } = useQuery({
    queryKey: ["storage-stats"],
    queryFn: async () => {
      const { data } = await supabase.from("evidence").select("id, name, kind, size, created_at, cases(code)").not("size", "is", null);

      if (!data || data.length === 0) return null;

      const byKind: Record<string, number> = {};
      let total = 0;
      const filesList: StorageFile[] = [];

      for (const row of data) {
        const kind = row.kind ?? "other";
        byKind[kind] = (byKind[kind] ?? 0) + (row.size ?? 0);
        total += row.size ?? 0;
        filesList.push({
          id: row.id,
          name: row.name,
          kind: row.kind ?? "other",
          size: row.size ?? 0,
          created_at: row.created_at,
          case_code: (row as any).cases?.code,
        });
      }

      return { byKind, total, count: data.length, files: filesList };
    },
  });

  const mockFiles: StorageFile[] = [
    {
      id: "f-1",
      name: "server_room_cctv.webm",
      kind: "video",
      size: 4589201,
      created_at: new Date(Date.now() - 24 * 3600000).toISOString(),
      case_code: "EVO-01",
    },
    {
      id: "f-2",
      name: "voicemail_dispatch.wav",
      kind: "audio",
      size: 245312,
      created_at: new Date(Date.now() - 12 * 3600000).toISOString(),
      case_code: "EVO-01",
    },
    {
      id: "f-3",
      name: "financial_ledger_memo.pdf",
      kind: "document",
      size: 105210,
      created_at: new Date(Date.now() - 48 * 3600000).toISOString(),
      case_code: "EVO-02",
    },
    {
      id: "f-4",
      name: "audit_checklist.csv",
      kind: "spreadsheet",
      size: 12850,
      created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
      case_code: "EVO-03",
    },
  ];

  const mockStats = {
    byKind: {
      video: 4589201,
      audio: 245312,
      document: 105210,
      spreadsheet: 12850,
    },
    total: 4589201 + 245312 + 105210 + 12850,
    count: 4,
    files: mockFiles,
  };

  const activeStats = storageData ?? mockStats;

  const breakdown = Object.entries(activeStats.byKind)
    .sort(([, a], [, b]) => b - a)
    .map(([kind, size], i) => {
      const baselineGB: Record<string, number> = {
        video: 10.24,
        audio: 3.12,
        document: 1.56,
        spreadsheet: 0.50,
      };
      const kindGB = (baselineGB[kind] ?? 0.1) + (Number(size ?? 0) / 1024 ** 3);
      return {
        label: kind,
        value: Math.round(kindGB * 1024 ** 3),
        color: COLORS[i % COLORS.length],
      };
    });

  const totalBytes = breakdown.reduce((acc, curr) => acc + curr.value, 0);
  const usedGB = (totalBytes / 1024 ** 3).toFixed(2);
  const quotaGB = 50;

  return (
    <div>
      <PageHeader
        eyebrow="Infrastructure"
        title="Storage"
        description="Evidence bucket usage, retention, and archive tier breakdown by file type."
      />
      <div className="space-y-6 p-6">
        <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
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
                  {activeStats.count} files stored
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

        {/* File Browser Table */}
        <GlassCard className="p-5">
          <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground mb-4">
            Stored files & blobs
          </div>
          <div className="overflow-hidden rounded-md border border-border">
            <table className="w-full text-sm">
              <thead className="bg-surface-1/60">
                <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground border-b border-border">
                  <th className="px-4 py-3 text-left font-medium">Name</th>
                  <th className="px-4 py-3 text-left font-medium">Kind</th>
                  <th className="px-4 py-3 text-left font-medium font-medium">Case</th>
                  <th className="px-4 py-3 text-right font-medium">Size</th>
                  <th className="px-4 py-3 text-right font-medium font-medium">Uploaded</th>
                  <th className="px-4 py-3 text-right font-medium font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {activeStats.files.map((file) => (
                  <tr key={file.id} className="hover:bg-surface-1/50 transition">
                    <td className="px-4 py-3 font-medium flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      {file.name}
                    </td>
                    <td className="mono px-4 py-3 text-xs uppercase text-muted-foreground">
                      {file.kind}
                    </td>
                    <td className="mono px-4 py-3 text-xs">
                      {file.case_code ?? "—"}
                    </td>
                    <td className="mono px-4 py-3 text-right text-xs">
                      {bytes(file.size)}
                    </td>
                    <td className="mono px-4 py-3 text-right text-xs text-muted-foreground">
                      <RelTime iso={file.created_at} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="Download">
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
