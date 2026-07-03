import { RelTime } from "@/components/shared/rel-time";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { tasks } from "@/lib/mock-data";
import { PriorityBadge } from "@/components/shared/badges";
import { relTime } from "@/lib/format";

export const Route = createFileRoute("/tasks")({
  head: () => ({ meta: [{ title: "Tasks · EVIDENCE OS" }] }),
  component: () => {
    const cols = ["todo","in-progress","review","done"] as const;
    return (
      <div>
        <PageHeader eyebrow="Workflow" title="Tasks" description="Assignments, checklists, and reviews across every open investigation." />
        <div className="grid gap-3 p-6 md:grid-cols-4">
          {cols.map((s) => (
            <GlassCard key={s} className="p-3">
              <div className="mono flex items-center justify-between text-[10.5px] uppercase tracking-wider text-muted-foreground">
                <span>{s.replace("-", " ")}</span>
                <span>{tasks.filter((t) => t.status === s).length}</span>
              </div>
              <div className="mt-3 space-y-2">
                {tasks.filter((t) => t.status === s).map((t) => (
                  <div key={t.id} className="rounded-md border border-border bg-surface-1/70 p-3">
                    <div className="flex items-center justify-between">
                      <PriorityBadge value={t.priority} />
                      <span className="mono text-[10.5px] text-muted-foreground">due <RelTime iso={t.due}/></span>
                    </div>
                    <div className="mt-2 text-sm font-medium">{t.title}</div>
                    <div className="mono mt-1 flex items-center justify-between text-[10.5px] text-muted-foreground">
                      <span>{t.assignee}</span>
                      <span>{t.checklist.filter((c) => c.done).length}/{t.checklist.length} · 💬 {t.comments}</span>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    );
  },
});
