import { RelTime } from "@/components/shared/rel-time";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Filter, LayoutGrid, List, Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CaseStatusBadge, PriorityBadge } from "@/components/shared/badges";
import { Avatar } from "@/components/shared/avatar";
import { cases } from "@/lib/mock-data";
import { relTime } from "@/lib/format";
import type { Case, Priority, CaseStatus } from "@/lib/types";

export const Route = createFileRoute("/cases")({
  head: () => ({ meta: [{ title: "Cases · EVIDENCE OS" }] }),
  component: CasesPage,
});

function CasesPage() {
  const [view, setView] = useState<"grid" | "list">("list");
  const [q, setQ] = useState("");
  const [priority, setPriority] = useState<Priority | "all">("all");
  const [status, setStatus] = useState<CaseStatus | "all">("all");

  const filtered = cases.filter((c) =>
    (q === "" || (c.title + c.code + c.description).toLowerCase().includes(q.toLowerCase())) &&
    (priority === "all" || c.priority === priority) &&
    (status === "all" || c.status === status)
  );

  return (
    <div>
      <PageHeader
        eyebrow="Investigations"
        title="Cases"
        description="All active, pending, and closed investigations across your organization."
        actions={<Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> New investigation</Button>}
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search cases…" className="h-8 w-72 pl-8" />
        </div>
        <FilterChips label="Priority" value={priority} onChange={setPriority as any} options={["all","low","medium","high","critical"]} />
        <FilterChips label="Status" value={status} onChange={setStatus as any} options={["all","open","active","pending","closed","archived"]} />
        <div className="ml-auto flex items-center gap-1 rounded-md border border-border bg-surface-1 p-0.5">
          <Button variant={view === "list" ? "secondary" : "ghost"} size="icon" className="h-7 w-7" onClick={() => setView("list")}><List className="h-3.5 w-3.5" /></Button>
          <Button variant={view === "grid" ? "secondary" : "ghost"} size="icon" className="h-7 w-7" onClick={() => setView("grid")}><LayoutGrid className="h-3.5 w-3.5" /></Button>
        </div>
      </div>

      <div className="p-6">
        {view === "list" ? (
          <GlassCard className="overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-surface-1/60">
                <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 text-left font-medium">Case</th>
                  <th className="px-4 py-3 text-left font-medium">Priority</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-left font-medium">Owner</th>
                  <th className="px-4 py-3 text-right font-medium">Evidence</th>
                  <th className="px-4 py-3 text-right font-medium">Risk</th>
                  <th className="px-4 py-3 text-right font-medium">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((c) => (
                  <tr key={c.id} className="group cursor-pointer transition hover:bg-surface-1/80">
                    <td className="px-4 py-3">
                      <Link to="/cases/$caseId" params={{ caseId: c.id }} className="block">
                        <div className="mono text-[11px] text-muted-foreground">{c.code}</div>
                        <div className="mt-0.5 truncate font-medium">{c.title}</div>
                      </Link>
                    </td>
                    <td className="px-4 py-3"><PriorityBadge value={c.priority} /></td>
                    <td className="px-4 py-3"><CaseStatusBadge value={c.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar initials={c.owner.initials} color={c.owner.avatarColor} size={22} />
                        <span className="text-sm">{c.owner.name}</span>
                      </div>
                    </td>
                    <td className="mono px-4 py-3 text-right">{c.evidenceCount}</td>
                    <td className="mono px-4 py-3 text-right">
                      <RiskChip value={c.risk} />
                    </td>
                    <td className="mono px-4 py-3 text-right text-xs text-muted-foreground"><RelTime iso={c.updatedAt}/></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((c) => <CaseCard key={c.id} c={c} />)}
          </div>
        )}
      </div>
    </div>
  );
}

function FilterChips<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: T[] }) {
  return (
    <div className="flex items-center gap-1">
      <span className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground"><Filter className="mr-1 inline h-3 w-3" />{label}</span>
      <div className="flex items-center gap-1 rounded-md border border-border bg-surface-1 p-0.5">
        {options.map((o) => (
          <button key={o} onClick={() => onChange(o)} className={`rounded px-2 py-1 text-[11px] capitalize transition ${value === o ? "bg-surface-3 text-foreground" : "text-muted-foreground hover:text-foreground"}`}>{o}</button>
        ))}
      </div>
    </div>
  );
}

function RiskChip({ value }: { value: number }) {
  const color = value >= 80 ? "text-critical" : value >= 60 ? "text-destructive" : value >= 40 ? "text-warning" : "text-success";
  return <span className={color}>{value}</span>;
}

function CaseCard({ c }: { c: Case }) {
  return (
    <Link to="/cases/$caseId" params={{ caseId: c.id }} className="glass-panel group block rounded-xl p-5 transition hover:-translate-y-0.5 hover:border-border-strong">
      <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">{c.code}</div>
      <h3 className="mt-1 truncate text-base font-semibold">{c.title}</h3>
      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{c.description}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <PriorityBadge value={c.priority} />
        <CaseStatusBadge value={c.status} />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-3">
        <div className="mono"><div className="text-[10px] uppercase tracking-wider text-muted-foreground">Evidence</div><div className="text-sm">{c.evidenceCount}</div></div>
        <div className="mono"><div className="text-[10px] uppercase tracking-wider text-muted-foreground">Timeline</div><div className="text-sm">{c.timelineEvents}</div></div>
        <div className="mono"><div className="text-[10px] uppercase tracking-wider text-muted-foreground">Risk</div><div className="text-sm"><RiskChip value={c.risk} /></div></div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <div className="flex -space-x-2">
          {c.team.slice(0, 3).map((u) => <Avatar key={u.id} initials={u.initials} color={u.avatarColor} size={22} className="ring-2 ring-surface-2" />)}
        </div>
        <span className="mono text-[10.5px] text-muted-foreground"><RelTime iso={c.updatedAt}/></span>
      </div>
    </Link>
  );
}
