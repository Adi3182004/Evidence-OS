import { RelTime } from "@/components/shared/rel-time";
import { createFileRoute } from "@tanstack/react-router";
import { Bell, CheckCheck, FileText, MessageSquare, Upload, User } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { notifications } from "@/lib/mock-data";
import { relTime } from "@/lib/format";

const iconFor = { processing: Bell, upload: Upload, comment: MessageSquare, report: FileText, mention: User, update: Bell };

export const Route = createFileRoute("/notifications")({
  head: () => ({ meta: [{ title: "Notifications · EVIDENCE OS" }] }),
  component: () => (
    <div>
      <PageHeader
        eyebrow="Signals"
        title="Notifications"
        description="Real-time alerts across the platform — mentions, uploads, processing completions, and case updates."
        actions={<Button size="sm" variant="outline"><CheckCheck className="mr-1.5 h-4 w-4" /> Mark all read</Button>}
      />
      <div className="p-6">
        <GlassCard className="divide-y divide-border">
          {notifications.map((n) => {
            const Icon = iconFor[n.kind];
            return (
              <div key={n.id} className={`flex items-start gap-4 p-4 ${!n.read ? "bg-primary/5" : ""}`}>
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-surface-1">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{n.title}</span>
                    {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>
                  <div className="mono mt-1 text-[10.5px] uppercase tracking-wider text-muted-foreground"><RelTime iso={n.ts}/> · {n.kind}</div>
                </div>
              </div>
            );
          })}
        </GlassCard>
      </div>
    </div>
  ),
});
