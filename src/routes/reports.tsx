import { RelTime } from "@/components/shared/rel-time";
import { createFileRoute } from "@tanstack/react-router";
import { FileBarChart2, FileText, Clock, ShieldAlert, Users, Activity, Waypoints, Layers } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { reports } from "@/lib/mock-data";
import { relTime } from "@/lib/format";

export const Route = createFileRoute("/reports")({
  head: () => ({ meta: [{ title: "Reports · EVIDENCE OS" }] }),
  component: ReportsPage,
});

const templates = [
  { name: "Executive Summary", icon: FileText, desc: "Board-ready narrative with key findings, risks, and recommended actions." },
  { name: "Timeline Report", icon: Clock, desc: "Chronological reconstruction of all correlated events with cited evidence." },
  { name: "Evidence Report", icon: Layers, desc: "Full evidence inventory with hashes, chain-of-custody, and metadata." },
  { name: "Media Report", icon: FileText, desc: "Images, video, and audio evidence with AI-generated summaries and annotations." },
  { name: "Case Summary", icon: FileBarChart2, desc: "Complete investigation summary suited for handover or legal review." },
  { name: "Activity Report", icon: Activity, desc: "Audit trail of user activity and system-generated actions." },
  { name: "Relationship Report", icon: Waypoints, desc: "Entity relationship graph with contextual analysis of key nodes." },
  { name: "Risk Report", icon: ShieldAlert, desc: "Risk scoring across entities, transactions, and behavioral patterns." },
];

function ReportsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Reporting"
        title="Reports & briefs"
        description="Templated reports and briefings — export to PDF, share via secure link, or print-view."
      />
      <div className="grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-4">
        {templates.map((t) => (
          <GlassCard key={t.name} className="group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-border-strong">
            <div className="flex h-10 w-10 items-center justify-center rounded-md" style={{ background: "var(--gradient-primary)" }}>
              <t.icon className="h-4 w-4 text-background" />
            </div>
            <div className="mt-3 font-semibold">{t.name}</div>
            <p className="mt-1 flex-1 text-xs text-muted-foreground">{t.desc}</p>
            <Button variant="outline" size="sm" className="mt-4">Generate</Button>
          </GlassCard>
        ))}
      </div>

      <div className="px-6 pb-6">
        <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">Recent reports</div>
        <GlassCard className="mt-3 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-surface-1/60">
              <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3 text-left font-medium">Report</th>
                <th className="px-4 py-3 text-left font-medium">Template</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Pages</th>
                <th className="px-4 py-3 text-right font-medium">Created</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {reports.map((r) => (
                <tr key={r.id} className="hover:bg-surface-1/50">
                  <td className="px-4 py-3">
                    <div className="font-medium">{r.title}</div>
                    <div className="mono text-[10.5px] text-muted-foreground">{r.author}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">{r.template}</td>
                  <td className="px-4 py-3">
                    <span className={`mono rounded-md border px-2 py-0.5 text-[10.5px] uppercase tracking-wider ${
                      r.status === "ready" ? "border-success/30 bg-success/15 text-success" :
                      r.status === "generating" ? "border-primary/30 bg-primary/15 text-primary" :
                      "border-border bg-surface-2 text-muted-foreground"
                    }`}>{r.status}</span>
                  </td>
                  <td className="mono px-4 py-3 text-right">{r.pages || "—"}</td>
                  <td className="mono px-4 py-3 text-right text-xs text-muted-foreground"><RelTime iso={r.createdAt}/></td>
                  <td className="px-4 py-3 text-right"><Button size="sm" variant="ghost">Open</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </GlassCard>
      </div>
    </div>
  );
}
