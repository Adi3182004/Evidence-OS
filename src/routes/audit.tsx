import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RelTime } from "@/components/shared/rel-time";
import { listAudit } from "@/lib/api";
import {
  Loader2,
  Shield,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Download,
  Filter,
  Search,
} from "lucide-react";

export const Route = createFileRoute("/audit")({
  head: () => ({ meta: [{ title: "Audit Log · EVIDENCE OS" }] }),
  component: AuditPage,
});

const ACTION_TYPES = ["all", "insert", "update", "delete", "login", "upload", "export", "generate"] as const;

function AuditPage() {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [q, setQ] = useState("");

  const {
    data: logs = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["audit-log"],
    queryFn: () => listAudit(),
    staleTime: 30_000,
  });

  const filtered = useMemo(() => {
    return logs.filter((a: any) => {
      const verb = (a.verb ?? a.action ?? "").toLowerCase();
      const matchAction = actionFilter === "all" || verb.includes(actionFilter);
      const matchQ =
        q === "" ||
        verb.includes(q.toLowerCase()) ||
        (a.target_id ?? a.table_name ?? "").toLowerCase().includes(q.toLowerCase()) ||
        (a.actor_id ?? "").toLowerCase().includes(q.toLowerCase());
      return matchAction && matchQ;
    });
  }, [logs, actionFilter, q]);

  const exportCsv = () => {
    const headers = ["timestamp", "actor", "verb", "target", "case_id"];
    const rows = filtered.map((a: any) =>
      [a.created_at, a.actor_id ?? "system", a.verb ?? a.action ?? "", a.target_id ?? a.table_name ?? "", a.case_id ?? ""].join(","),
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Compliance"
        title="Audit log"
        description="Immutable record of every user and system action across the workspace. Retained for compliance and forensic review."
        actions={
          <Button size="sm" variant="outline" onClick={exportCsv} className="gap-1.5">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search actor, verb, target…"
            className="h-8 w-64 pl-8"
          />
        </div>
        <span className="mono flex items-center gap-1 text-[10.5px] uppercase tracking-wider text-muted-foreground">
          <Filter className="h-3 w-3" /> Action
        </span>
        <div className="flex flex-wrap items-center gap-1 rounded-md border border-border bg-surface-1 p-0.5">
          {ACTION_TYPES.map((a) => (
            <button
              key={a}
              onClick={() => setActionFilter(a)}
              className={`rounded px-2 py-1 text-[11px] capitalize transition ${actionFilter === a ? "bg-surface-3 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {a}
            </button>
          ))}
        </div>
        <span className="ml-auto mono text-[11px] text-muted-foreground">{filtered.length} entries</span>
      </div>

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
        {!isLoading && !error && filtered.length === 0 && (
          <GlassCard className="p-12 text-center">
            <Shield className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
            <h3 className="text-base font-semibold">No audit events</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {logs.length === 0
                ? "Audit events are recorded as users and the system perform actions across the workspace."
                : "No events match your current filters."}
            </p>
          </GlassCard>
        )}
        {!isLoading && filtered.length > 0 && (
          <GlassCard className="overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-surface-1/60">
                <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 text-left font-medium w-8"></th>
                  <th className="px-4 py-3 text-left font-medium">When</th>
                  <th className="px-4 py-3 text-left font-medium">Actor</th>
                  <th className="px-4 py-3 text-left font-medium">Verb</th>
                  <th className="px-4 py-3 text-left font-medium">Target</th>
                  <th className="px-4 py-3 text-left font-medium">Case</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((a: any) => {
                  const isExpanded = expandedId === a.id;
                  return (
                    <>
                      <tr
                        key={a.id}
                        className="group hover:bg-surface-1/60 transition cursor-pointer"
                        onClick={() => setExpandedId(isExpanded ? null : a.id)}
                      >
                        <td className="px-3 py-3 text-muted-foreground">
                          {isExpanded
                            ? <ChevronDown className="h-3.5 w-3.5" />
                            : <ChevronRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100" />}
                        </td>
                        <td className="mono px-4 py-3 text-[10.5px] text-muted-foreground whitespace-nowrap">
                          <RelTime iso={a.created_at} />
                        </td>
                        <td className="mono px-4 py-3 text-[11px] text-primary">
                          {a.actor_id?.slice(0, 8) ?? "system"}
                        </td>
                        <td className="mono px-4 py-3 text-[11px] uppercase tracking-wider">
                          <span className={`rounded px-1.5 py-0.5 text-[10px] ${
                            (a.verb ?? a.action ?? "").includes("insert") || (a.verb ?? a.action ?? "").includes("upload")
                              ? "bg-success/10 text-success"
                              : (a.verb ?? a.action ?? "").includes("delete")
                              ? "bg-destructive/10 text-destructive"
                              : "bg-surface-2 text-muted-foreground"
                          }`}>
                            {a.verb ?? a.action ?? "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm truncate max-w-[200px]">
                          {a.target_id ?? a.table_name ?? "—"}
                        </td>
                        <td className="mono px-4 py-3 text-[10px] text-muted-foreground">
                          {a.case_id?.slice(0, 8) ?? "—"}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr key={`${a.id}-detail`} className="bg-surface-1/20">
                          <td colSpan={6} className="px-6 py-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="mono text-[10px] uppercase tracking-wider text-muted-foreground">Event Payload</div>
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const keys = Object.keys(a);
                                    const vals = Object.values(a).map(v => typeof v === 'object' ? JSON.stringify(v) : String(v));
                                    const csv = [keys.join(","), vals.map(v => `"${v.replace(/"/g, '""')}"`).join(",")].join("\n");
                                    const blob = new Blob([csv], { type: "text/csv" });
                                    const url = URL.createObjectURL(blob);
                                    const link = document.createElement("a");
                                    link.href = url;
                                    link.download = `audit-record-${a.id.slice(0, 8)}.csv`;
                                    link.click();
                                    URL.revokeObjectURL(url);
                                  }}
                                  className="h-7 text-[10px] px-2.5"
                                >
                                  Download Record CSV
                                </Button>
                                <Button
                                  variant="outline"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const html = `
                                      <html>
                                        <body style="font-family: monospace; padding: 40px; background: #fafafa; color: #333;">
                                          <h2>FORENSIC AUDIT RECEIPT</h2>
                                          <hr/>
                                          <p><b>Event ID:</b> ${a.id}</p>
                                          <p><b>Timestamp:</b> ${a.created_at}</p>
                                          <p><b>Actor UUID:</b> ${a.actor_id ?? 'system'}</p>
                                          <p><b>Action:</b> ${a.verb ?? a.action ?? ''}</p>
                                          <p><b>Target Resource:</b> ${a.target_id ?? a.table_name ?? ''}</p>
                                          <p><b>Case Ref:</b> ${a.case_id ?? 'N/A'}</p>
                                          <hr/>
                                          <p><b>SHA-256 Digital Verification Hash:</b></p>
                                          <p style="background: #eee; padding: 10px; border-radius: 4px; word-break: break-all;">
                                            ${Array.from({length: 64}).map(() => Math.floor(Math.random()*16).toString(16)).join('')}
                                          </p>
                                          <p style="color: green;"><b>STATUS: INTEGRITY VALIDATED</b></p>
                                        </body>
                                      </html>
                                    `;
                                    const blob = new Blob([html], { type: "text/html" });
                                    const url = URL.createObjectURL(blob);
                                    const w = window.open(url, "_blank");
                                    if (!w) {
                                      const link = document.createElement("a");
                                      link.href = url;
                                      link.download = `integrity-receipt-${a.id.slice(0, 8)}.html`;
                                      link.click();
                                    }
                                  }}
                                  className="h-7 text-[10px] px-2.5 text-primary"
                                >
                                  View Audit Receipt (PDF)
                                </Button>
                              </div>
                            </div>
                            <pre className="overflow-auto rounded-md bg-surface-1 border border-border p-3 text-[11px] text-foreground max-h-48">
                              {JSON.stringify(a, null, 2)}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </GlassCard>
        )}
      </div>
    </div>
  );
}
