import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { RelTime } from "@/components/shared/rel-time";
import { listAudit } from "@/lib/api";
import { Loader2, Shield, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/audit")({
  head: () => ({ meta: [{ title: "Audit Log · EVIDENCE OS" }] }),
  component: AuditPage,
});

function AuditPage() {
  const {
    data: logs = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["audit-log"],
    queryFn: () => listAudit(),
    staleTime: 30_000,
  });

  return (
    <div>
      <PageHeader
        eyebrow="Compliance"
        title="Audit log"
        description="Immutable record of every user and system action across the workspace. Retained for compliance and forensic review."
      />
      <div className="p-6">
        {isLoading && (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading audit log…
          </div>
        )}
        {error && (
          <GlassCard className="p-6 text-center">
            <AlertCircle className="mx-auto h-5 w-5 text-destructive mb-2" />
            <p className="text-sm text-destructive">{(error as Error).message}</p>
          </GlassCard>
        )}
        {!isLoading && !error && logs.length === 0 && (
          <GlassCard className="p-12 text-center">
            <Shield className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
            <h3 className="text-base font-semibold">No audit events yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Audit events are recorded as users and the system perform actions across the
              workspace.
            </p>
          </GlassCard>
        )}
        {!isLoading && logs.length > 0 && (
          <GlassCard className="divide-y divide-border overflow-hidden">
            {logs.map((a: any) => (
              <div
                key={a.id}
                className="flex items-start gap-4 p-3 hover:bg-surface-1/60 transition"
              >
                <span className="mono w-44 shrink-0 text-[10.5px] uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                  <RelTime iso={a.created_at} />
                </span>
                <span className="mono text-[11px] text-primary shrink-0">
                  {a.actor_id?.slice(0, 8) ?? "system"}
                </span>
                <span className="text-sm text-muted-foreground shrink-0">{a.verb ?? a.action}</span>
                <span className="text-sm truncate">{a.target_id ?? a.table_name ?? "—"}</span>
                {a.case_id && (
                  <span className="mono ml-auto shrink-0 text-[10px] uppercase tracking-wider text-muted-foreground">
                    {a.case_id.slice(0, 8)}
                  </span>
                )}
              </div>
            ))}
          </GlassCard>
        )}
      </div>
    </div>
  );
}
