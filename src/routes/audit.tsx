import { RelTime } from "@/components/shared/rel-time";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { activity } from "@/lib/mock-data";
import { relTime } from "@/lib/format";

export const Route = createFileRoute("/audit")({
  head: () => ({ meta: [{ title: "Audit Log · EVIDENCE OS" }] }),
  component: () => (
    <div>
      <PageHeader eyebrow="Compliance" title="Audit log" description="Immutable record of every user and system action across the workspace." />
      <div className="p-6">
        <GlassCard className="divide-y divide-border">
          {activity.concat(activity, activity).map((a, i) => (
            <div key={i} className="flex items-start gap-4 p-3">
              <span className="mono w-40 shrink-0 text-[10.5px] uppercase tracking-wider text-muted-foreground"><RelTime iso={a.ts}/></span>
              <span className="mono text-[11px] text-primary">{a.actor}</span>
              <span className="text-sm text-muted-foreground">{a.verb}</span>
              <span className="text-sm">{a.target}</span>
            </div>
          ))}
        </GlassCard>
      </div>
    </div>
  ),
});
