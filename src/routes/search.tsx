import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search as SearchIcon, Save, Star, X, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cases, evidenceFiles, people, vehicles } from "@/lib/mock-data";
import { EvidenceStatusBadge, PriorityBadge } from "@/components/shared/badges";

export const Route = createFileRoute("/search")({
  head: () => ({ meta: [{ title: "Search · EVIDENCE OS" }] }),
  component: SearchPage,
});

interface Clause { field: string; op: string; value: string }

function SearchPage() {
  const [q, setQ] = useState("");
  const [clauses, setClauses] = useState<Clause[]>([{ field: "case.tag", op: "contains", value: "financial" }]);

  const term = q.toLowerCase();
  const caseHits = cases.filter((c) => (c.title + c.code + c.description).toLowerCase().includes(term));
  const evHits = evidenceFiles.filter((f) => f.name.toLowerCase().includes(term));
  const peopleHits = people.filter((p) => p.name.toLowerCase().includes(term));
  const vehHits = vehicles.filter((v) => v.plate.toLowerCase().includes(term));

  return (
    <div>
      <PageHeader
        eyebrow="Universal Search"
        title="Search everything"
        description="Full-text and structured search across cases, evidence, entities, timelines, and reports."
      />
      <div className="p-6">
        <GlassCard className="p-5">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search cases, evidence, people, plates, hashes…" className="h-11 pl-10 text-base" autoFocus />
          </div>

          <div className="mt-4">
            <div className="mono flex items-center justify-between text-[10.5px] uppercase tracking-wider text-muted-foreground">
              Advanced query
              <button onClick={() => setClauses([...clauses, { field: "case.priority", op: "equals", value: "high" }])} className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 hover:text-foreground"><Plus className="h-3 w-3" /> add clause</button>
            </div>
            <div className="mt-2 space-y-2">
              {clauses.map((c, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2">
                  <select value={c.field} onChange={(e) => { const n = [...clauses]; n[i].field = e.target.value; setClauses(n); }} className="h-8 rounded-md border border-border bg-surface-1 px-2 text-xs">
                    {["case.title","case.tag","case.priority","evidence.kind","evidence.hash","person.name","vehicle.plate","event.location","report.template"].map((f) => <option key={f}>{f}</option>)}
                  </select>
                  <select value={c.op} onChange={(e) => { const n = [...clauses]; n[i].op = e.target.value; setClauses(n); }} className="h-8 rounded-md border border-border bg-surface-1 px-2 text-xs">
                    {["equals","contains","starts with","in","greater than","less than"].map((o) => <option key={o}>{o}</option>)}
                  </select>
                  <Input value={c.value} onChange={(e) => { const n = [...clauses]; n[i].value = e.target.value; setClauses(n); }} className="h-8 w-48 text-xs" />
                  <button onClick={() => setClauses(clauses.filter((_, j) => j !== i))} className="rounded p-1 text-muted-foreground hover:text-destructive"><X className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <div className="mono flex items-center gap-3 text-[11px] text-muted-foreground">
              <button className="inline-flex items-center gap-1 hover:text-foreground"><Save className="h-3 w-3" /> save search</button>
              <button className="inline-flex items-center gap-1 hover:text-foreground"><Star className="h-3 w-3" /> saved (4)</button>
            </div>
            <Button size="sm">Run query</Button>
          </div>
        </GlassCard>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <ResultGroup title="Cases" count={caseHits.length}>
            {caseHits.slice(0, 5).map((c) => (
              <div key={c.id} className="rounded-md border border-border bg-surface-1/60 p-3">
                <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">{c.code}</div>
                <div className="mt-0.5 text-sm font-medium">{c.title}</div>
                <div className="mt-1"><PriorityBadge value={c.priority} /></div>
              </div>
            ))}
          </ResultGroup>
          <ResultGroup title="Evidence" count={evHits.length}>
            {evHits.slice(0, 5).map((f) => (
              <div key={f.id} className="rounded-md border border-border bg-surface-1/60 p-3">
                <div className="mono truncate text-[11px]">{f.name}</div>
                <div className="mono truncate text-[10.5px] text-muted-foreground">{f.hash}</div>
                <div className="mt-1"><EvidenceStatusBadge value={f.status} /></div>
              </div>
            ))}
          </ResultGroup>
          <ResultGroup title="People" count={peopleHits.length}>
            {peopleHits.slice(0, 5).map((p) => (
              <div key={p.id} className="rounded-md border border-border bg-surface-1/60 p-3 text-sm">{p.name} <span className="text-muted-foreground">— {p.role}</span></div>
            ))}
          </ResultGroup>
          <ResultGroup title="Vehicles" count={vehHits.length}>
            {vehHits.slice(0, 5).map((v) => (
              <div key={v.id} className="rounded-md border border-border bg-surface-1/60 p-3 text-sm mono">{v.plate} <span className="text-muted-foreground">— {v.make} {v.model}</span></div>
            ))}
          </ResultGroup>
        </div>
      </div>
    </div>
  );
}

function ResultGroup({ title, count, children }: any) {
  return (
    <GlassCard className="p-4">
      <div className="mono flex items-center justify-between text-[10.5px] uppercase tracking-wider text-muted-foreground">
        <span>{title}</span><span>{count} results</span>
      </div>
      <div className="mt-3 space-y-2">{children}</div>
    </GlassCard>
  );
}
