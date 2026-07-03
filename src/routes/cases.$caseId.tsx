import { RelTime } from "@/components/shared/rel-time";
import { createFileRoute, Link } from "@tanstack/react-router";
import { RealCaseWorkspace } from "@/features/cases/real-case-workspace";
import { useState } from "react";
import {
  FileText, Clock, Waypoints, Image as ImageIcon, StickyNote, CheckSquare, Users,
  Building2, Car, MapPin, FileBarChart2, Settings2, ScrollText, Shield, ArrowLeft, Pin, Share2, Download,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { CaseStatusBadge, PriorityBadge } from "@/components/shared/badges";
import { Avatar } from "@/components/shared/avatar";
import { cases, evidenceFiles, timelineEvents, people, vehicles, organizations, tasks, reports, activity } from "@/lib/mock-data";
import { bytes, shortDate } from "@/lib/format";
import { EvidenceGridInline } from "@/features/evidence/evidence-grid-inline";
import { TimelineTrack } from "@/features/timeline/timeline-track";
import { GraphCanvas } from "@/features/graph/graph-canvas";

const TABS = [
  { id: "overview", label: "Overview", icon: Shield },
  { id: "evidence", label: "Evidence", icon: FileText },
  { id: "timeline", label: "Timeline", icon: Clock },
  { id: "graph", label: "Graph", icon: Waypoints },
  { id: "media", label: "Media", icon: ImageIcon },
  { id: "notes", label: "Notes", icon: StickyNote },
  { id: "tasks", label: "Tasks", icon: CheckSquare },
  { id: "people", label: "People", icon: Users },
  { id: "organizations", label: "Orgs", icon: Building2 },
  { id: "vehicles", label: "Vehicles", icon: Car },
  { id: "locations", label: "Locations", icon: MapPin },
  { id: "reports", label: "Reports", icon: FileBarChart2 },
  { id: "activity", label: "Activity", icon: ScrollText },
  { id: "settings", label: "Settings", icon: Settings2 },
] as const;

type TabId = typeof TABS[number]["id"];

export const Route = createFileRoute("/cases/$caseId")({
  head: () => ({ meta: [{ title: "Case · EVIDENCE OS" }] }),
  notFoundComponent: () => (
    <div className="p-10 text-center text-muted-foreground">Case not found.</div>
  ),
  component: CaseWorkspaceRoute,
});

function CaseWorkspaceRoute() {
  const { caseId } = Route.useParams();
  const mock = cases.find((x) => x.id === caseId);
  if (mock) return <CaseWorkspace c={mock} />;
  return <RealCaseWorkspace caseId={caseId} />;
}

function CaseWorkspace({ c }: { c: (typeof cases)[number] }) {
  const [tab, setTab] = useState<TabId>("overview");
  const caseEvidence = evidenceFiles.filter((e) => e.caseId === c.id);
  const caseTimeline = timelineEvents.filter((e) => e.caseId === c.id);
  const casePeople = people.filter((p) => p.caseId === c.id);
  const caseVehicles = vehicles.filter((v) => v.caseId === c.id);
  const caseOrgs = organizations.filter((o) => o.caseId === c.id);
  const caseTasks = tasks.filter((t) => t.caseId === c.id);
  const caseReports = reports.filter((r) => r.caseId === c.id);
  const caseActivity = activity.filter((a) => a.caseId === c.id);

  return (
    <div>
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2">
            <Link to="/cases" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3 w-3" /> Cases</Link>
            <span>/ {c.code}</span>
          </span>
        }
        title={
          <span className="flex items-center gap-3">
            {c.title}
            {c.pinned && <Pin className="h-4 w-4 text-primary" />}
          </span>
        }
        description={c.description}
        actions={
          <>
            <div className="flex items-center gap-2"><PriorityBadge value={c.priority} /><CaseStatusBadge value={c.status} /></div>
            <Button size="sm" variant="outline"><Share2 className="mr-1.5 h-3.5 w-3.5" /> Share</Button>
            <Button size="sm"><Download className="mr-1.5 h-3.5 w-3.5" /> Export</Button>
          </>
        }
      />

      {/* Sub-nav */}
      <div className="sticky top-14 z-20 border-b border-border bg-background/70 backdrop-blur-xl">
        <div className="scrollbar-thin flex gap-0.5 overflow-x-auto px-4">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-medium transition ${
                tab === t.id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6">
        {tab === "overview" && <Overview c={c} evidence={caseEvidence} timeline={caseTimeline} activity={caseActivity} />}
        {tab === "evidence" && <EvidenceGridInline files={caseEvidence} />}
        {tab === "timeline" && <TimelineTrack events={caseTimeline} />}
        {tab === "graph" && <GraphCanvas />}
        {tab === "media" && <EvidenceGridInline files={caseEvidence.filter((f) => ["image","video","audio","pdf"].includes(f.kind))} />}
        {tab === "notes" && <NotesPanel />}
        {tab === "tasks" && <TasksPanel tasks={caseTasks} />}
        {tab === "people" && <PeoplePanel people={casePeople} />}
        {tab === "organizations" && <OrgsPanel orgs={caseOrgs} />}
        {tab === "vehicles" && <VehiclesPanel vehicles={caseVehicles} />}
        {tab === "locations" && <LocationsPanel c={c} />}
        {tab === "reports" && <ReportsPanel reports={caseReports} />}
        {tab === "activity" && <ActivityPanel events={caseActivity} />}
        {tab === "settings" && <SettingsPanel c={c} />}
      </div>
    </div>
  );
}

function Overview({ c, evidence, timeline, activity }: any) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <GlassCard className="p-5 lg:col-span-2">
        <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Case brief</div>
        <p className="mt-2 text-sm leading-relaxed text-foreground/90">{c.description}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ["Owner", c.owner.name],
            ["Location", c.location],
            ["Started", shortDate(c.startDate)],
            ["Progress", `${c.progress}%`],
          ].map(([l, v]) => (
            <div key={l as string}>
              <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">{l}</div>
              <div className="mt-0.5 text-sm">{v}</div>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">Progress</div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3">
            <div className="h-full" style={{ width: `${c.progress}%`, background: "var(--gradient-primary)" }} />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {c.tags.map((t: string) => <span key={t} className="rounded border border-border bg-surface-1 px-2 py-0.5 mono text-[10.5px] uppercase tracking-wider text-muted-foreground">#{t}</span>)}
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Team</div>
        <h3 className="mt-1 text-base font-semibold">Assigned analysts</h3>
        <div className="mt-3 space-y-2.5">
          {c.team.map((u: any) => (
            <div key={u.id} className="flex items-center gap-3">
              <Avatar initials={u.initials} color={u.avatarColor} size={30} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm">{u.name}</div>
                <div className="mono truncate text-[10.5px] uppercase tracking-wider text-muted-foreground">{u.role}</div>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard className="p-5 lg:col-span-2">
        <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Recent evidence</div>
        <div className="mt-3">
          <EvidenceGridInline files={evidence.slice(0, 6)} compact />
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Activity</div>
        <div className="mt-3 space-y-3">
          {activity.slice(0, 5).map((a: any) => (
            <div key={a.id} className="text-sm">
              <div><span className="font-medium">{a.actor}</span> <span className="text-muted-foreground">{a.verb}</span> <span className="font-medium">{a.target}</span></div>
              <div className="mono text-[10.5px] text-muted-foreground"><RelTime iso={a.ts}/></div>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard className="p-5 lg:col-span-3">
        <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Timeline preview</div>
        <div className="mt-3"><TimelineTrack events={timeline.slice(0, 20)} compact /></div>
      </GlassCard>
    </div>
  );
}

function NotesPanel() {
  return (
    <GlassCard className="p-5">
      <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">Case notes</div>
      <textarea className="mt-3 h-64 w-full resize-none rounded-md border border-border bg-surface-1 p-3 text-sm outline-none focus:border-primary" placeholder="Start typing case notes… Support for @mentions and #tags coming online." />
      <div className="mt-2 flex justify-end gap-2">
        <Button variant="outline" size="sm">Discard</Button>
        <Button size="sm">Save</Button>
      </div>
    </GlassCard>
  );
}

function TasksPanel({ tasks }: any) {
  const cols = ["todo","in-progress","review","done"] as const;
  return (
    <div className="grid gap-3 md:grid-cols-4">
      {cols.map((s) => (
        <GlassCard key={s} className="p-3">
          <div className="mono flex items-center justify-between text-[10.5px] uppercase tracking-wider text-muted-foreground">
            <span>{s.replace("-", " ")}</span>
            <span>{tasks.filter((t: any) => t.status === s).length}</span>
          </div>
          <div className="mt-3 space-y-2">
            {tasks.filter((t: any) => t.status === s).map((t: any) => (
              <div key={t.id} className="rounded-md border border-border bg-surface-1/70 p-3">
                <div className="flex items-center justify-between"><PriorityBadge value={t.priority} /><span className="mono text-[10.5px] text-muted-foreground"><RelTime iso={t.due}/></span></div>
                <div className="mt-2 text-sm font-medium">{t.title}</div>
                <div className="mono mt-1 text-[10.5px] text-muted-foreground">{t.assignee}</div>
              </div>
            ))}
          </div>
        </GlassCard>
      ))}
    </div>
  );
}

function PeoplePanel({ people }: any) {
  if (!people.length) return <Empty label="No persons of interest linked yet." />;
  return (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {people.map((p: any) => (
        <GlassCard key={p.id} className="p-4">
          <div className="flex items-center gap-3">
            <Avatar initials={p.name.split(" ").map((n: string) => n[0]).join("")} color="oklch(0.72 0.16 210)" size={40} />
            <div className="min-w-0">
              <div className="truncate font-medium">{p.name}</div>
              <div className="mono truncate text-[10.5px] uppercase tracking-wider text-muted-foreground">{p.role}</div>
            </div>
            <div className="ml-auto text-right">
              <div className="mono text-[10.5px] uppercase text-muted-foreground">Risk</div>
              <div className="mono text-sm text-warning">{p.risk}</div>
            </div>
          </div>
          <dl className="mono mt-3 grid grid-cols-2 gap-y-1 text-[11px]">
            {p.phone && <><dt className="text-muted-foreground">phone</dt><dd className="text-right">{p.phone}</dd></>}
            {p.email && <><dt className="text-muted-foreground">email</dt><dd className="truncate text-right">{p.email}</dd></>}
            {p.org && <><dt className="text-muted-foreground">org</dt><dd className="text-right">{p.org}</dd></>}
            {p.location && <><dt className="text-muted-foreground">loc</dt><dd className="text-right">{p.location}</dd></>}
          </dl>
        </GlassCard>
      ))}
    </div>
  );
}

function OrgsPanel({ orgs }: any) {
  if (!orgs.length) return <Empty label="No organizations linked." />;
  return (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {orgs.map((o: any) => (
        <GlassCard key={o.id} className="p-4">
          <div className="flex items-center gap-3"><Building2 className="h-5 w-5 text-muted-foreground" /><div className="font-medium">{o.name}</div></div>
          <div className="mono mt-2 grid grid-cols-2 gap-y-1 text-[11px]">
            <span className="text-muted-foreground">type</span><span className="text-right">{o.type}</span>
            <span className="text-muted-foreground">country</span><span className="text-right">{o.country}</span>
            <span className="text-muted-foreground">risk</span><span className="text-right text-warning">{o.risk}</span>
          </div>
        </GlassCard>
      ))}
    </div>
  );
}

function VehiclesPanel({ vehicles }: any) {
  if (!vehicles.length) return <Empty label="No vehicles linked." />;
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {vehicles.map((v: any) => (
        <GlassCard key={v.id} className="p-4">
          <div className="flex items-center gap-3"><Car className="h-5 w-5 text-muted-foreground" /><div className="mono font-medium">{v.plate}</div></div>
          <div className="mt-2 text-sm">{v.year} {v.make} {v.model} · {v.color}</div>
          <div className="mono mt-2 text-[11px] text-muted-foreground">{v.sightings} sightings{v.owner && ` · owner ${v.owner}`}</div>
        </GlassCard>
      ))}
    </div>
  );
}

function LocationsPanel({ c }: any) {
  return (
    <GlassCard className="p-6">
      <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">Geographic focus</div>
      <div className="mt-4 relative aspect-[16/8] w-full overflow-hidden rounded-lg border border-border bg-grid">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <MapPin className="mx-auto h-10 w-10 text-primary" />
            <div className="mt-2 text-sm font-medium">{c.location}</div>
            <div className="mono mt-1 text-[10.5px] uppercase tracking-wider text-muted-foreground">geospatial view · placeholder</div>
          </div>
        </div>
        <div className="absolute left-4 top-4 rounded-md border border-border bg-surface-1/80 px-3 py-2 mono text-[11px]">
          <div>47.3769° N</div>
          <div>8.5417° E</div>
        </div>
      </div>
    </GlassCard>
  );
}

function ReportsPanel({ reports }: any) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {reports.length ? reports.map((r: any) => (
        <GlassCard key={r.id} className="p-4">
          <div className="flex items-center gap-2 mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
            <FileBarChart2 className="h-3.5 w-3.5" /> {r.template}
          </div>
          <div className="mt-2 font-medium">{r.title}</div>
          <div className="mono mt-2 text-[10.5px] text-muted-foreground">{r.pages} pages · {r.author} · <RelTime iso={r.createdAt}/></div>
          <div className="mt-3 flex gap-2"><Button size="sm" variant="outline">Preview</Button><Button size="sm">Export PDF</Button></div>
        </GlassCard>
      )) : <Empty label="No reports generated for this case yet." />}
    </div>
  );
}

function ActivityPanel({ events }: any) {
  return (
    <GlassCard className="p-5">
      <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">Audit trail</div>
      <div className="mt-4 space-y-3">
        {events.map((a: any) => (
          <div key={a.id} className="flex items-start gap-3">
            <div className="mt-1 h-1.5 w-1.5 rounded-full bg-primary" />
            <div>
              <div className="text-sm"><span className="font-medium">{a.actor}</span> <span className="text-muted-foreground">{a.verb}</span> <span className="font-medium">{a.target}</span></div>
              <div className="mono text-[10.5px] text-muted-foreground"><RelTime iso={a.ts}/></div>
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

function SettingsPanel({ c }: any) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <GlassCard className="p-5">
        <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">Case metadata</div>
        <div className="mt-3 space-y-3">
          <Field label="Title" value={c.title} />
          <Field label="Code" value={c.code} />
          <Field label="Location" value={c.location} />
        </div>
      </GlassCard>
      <GlassCard className="p-5">
        <div className="mono text-[10.5px] uppercase tracking-wider text-destructive">Danger zone</div>
        <p className="mt-2 text-sm text-muted-foreground">Archive, seal, or transfer ownership of this investigation. Actions here are logged in the audit trail.</p>
        <div className="mt-4 flex gap-2">
          <Button variant="outline" size="sm">Archive</Button>
          <Button variant="destructive" size="sm">Seal case</Button>
        </div>
      </GlassCard>
    </div>
  );
}

function Field({ label, value }: any) {
  return (
    <label className="block">
      <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <input defaultValue={value} className="mt-1 w-full rounded-md border border-border bg-surface-1 px-3 py-2 text-sm outline-none focus:border-primary" />
    </label>
  );
}

function Empty({ label }: { label: string }) {
  return <div className="glass-panel rounded-xl p-10 text-center text-sm text-muted-foreground">{label}</div>;
}
