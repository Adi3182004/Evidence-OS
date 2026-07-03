import { RelTime } from "@/components/shared/rel-time";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { ProcessingBadge } from "@/components/shared/badges";
import { evidenceFiles } from "@/lib/mock-data";
import { bytes, relTime } from "@/lib/format";

export const Route = createFileRoute("/queue")({
  head: () => ({ meta: [{ title: "Processing Queue · EVIDENCE OS" }] }),
  component: () => (
    <div>
      <PageHeader eyebrow="Pipeline" title="Processing queue" description="Every file in the AI pipeline — uploaded, queued, processing, completed, failed, or cancelled." />
      <div className="p-6">
        <GlassCard className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-surface-1/60">
              <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3 text-left font-medium">File</th>
                <th className="px-4 py-3 text-left font-medium">Kind</th>
                <th className="px-4 py-3 text-left font-medium">Stage</th>
                <th className="px-4 py-3 text-right font-medium">Progress</th>
                <th className="px-4 py-3 text-right font-medium">Size</th>
                <th className="px-4 py-3 text-right font-medium">Uploaded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {evidenceFiles.map((f) => (
                <tr key={f.id} className="hover:bg-surface-1/60">
                  <td className="mono px-4 py-2.5 text-xs">{f.name}</td>
                  <td className="mono px-4 py-2.5 text-[10.5px] uppercase tracking-wider text-muted-foreground">{f.kind}</td>
                  <td className="px-4 py-2.5"><ProcessingBadge value={f.processing} /></td>
                  <td className="px-4 py-2.5">
                    <div className="ml-auto h-1.5 w-32 overflow-hidden rounded-full bg-surface-3">
                      <div className="h-full" style={{ width: `${f.progress}%`, background: f.processing === "failed" ? "oklch(0.62 0.22 25)" : "var(--gradient-primary)" }} />
                    </div>
                  </td>
                  <td className="mono px-4 py-2.5 text-right text-xs">{bytes(f.size)}</td>
                  <td className="mono px-4 py-2.5 text-right text-xs text-muted-foreground"><RelTime iso={f.uploadedAt}/></td>
                </tr>
              ))}
            </tbody>
          </table>
        </GlassCard>
      </div>
    </div>
  ),
});
