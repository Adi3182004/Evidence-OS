import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search as SearchIcon, Save, Star, Loader2, Trash2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { globalSearch, listSavedViews, createSavedView, deleteSavedView } from "@/lib/api";
import { PriorityBadge } from "@/components/shared/badges";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/search")({
  head: () => ({ meta: [{ title: "Search · EVIDENCE OS" }] }),
  component: SearchPage,
});

function SearchPage() {
  const [q, setQ] = useState("");
  const [ran, setRan] = useState("");
  const qc = useQueryClient();

  const { data, isFetching } = useQuery({
    queryKey: ["global-search", ran],
    queryFn: () => globalSearch(ran),
    enabled: ran.length >= 2,
  });
  const { data: saved = [] } = useQuery({
    queryKey: ["saved-views", "search"],
    queryFn: () => listSavedViews("search"),
  });

  const save = useMutation({
    mutationFn: (name: string) => createSavedView({ name, kind: "search", query: { q: ran } }),
    onSuccess: () => {
      toast.success("View saved");
      qc.invalidateQueries({ queryKey: ["saved-views", "search"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });
  const del = useMutation({
    mutationFn: (id: string) => deleteSavedView(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["saved-views", "search"] }),
  });

  const [saveOpen, setSaveOpen] = useState(false);
  const [saveName, setSaveName] = useState("");

  const run = () => setRan(q.trim());

  return (
    <div>
      <PageHeader
        eyebrow="Universal Search"
        title="Search everything"
        description="Full-text search across cases, evidence (including OCR + transcripts), people, vehicles, and organizations."
      />
      <div className="grid gap-6 p-6 lg:grid-cols-[1fr_260px]">
        <div>
          <GlassCard className="p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                run();
              }}
              className="relative"
            >
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search cases, evidence, plates, names, transcripts…"
                className="h-11 pl-10 text-base"
                autoFocus
              />
            </form>
            <div className="mt-3 flex items-center justify-between">
              <div className="mono flex items-center gap-3 text-[11px] text-muted-foreground">
                <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
                  <DialogTrigger asChild>
                    <button
                      disabled={!ran}
                      className="inline-flex items-center gap-1 hover:text-foreground disabled:opacity-40"
                    >
                      <Save className="h-3 w-3" /> save search
                    </button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Save this search</DialogTitle>
                    </DialogHeader>
                    <Input
                      placeholder="Name this view"
                      value={saveName}
                      onChange={(e) => setSaveName(e.target.value)}
                    />
                    <DialogFooter>
                      <Button
                        disabled={!saveName || save.isPending}
                        onClick={() => {
                          save.mutate(saveName);
                          setSaveOpen(false);
                          setSaveName("");
                        }}
                      >
                        Save
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3 w-3" /> saved ({saved.length})
                </span>
              </div>
              <Button size="sm" onClick={run} disabled={!q.trim()}>
                {isFetching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Run query"}
              </Button>
            </div>
          </GlassCard>

          {ran && data && (
            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <ResultGroup title="Cases" count={data.cases.length}>
                {data.cases.map((c) => (
                  <Link
                    key={c.id}
                    to="/cases/$caseId"
                    params={{ caseId: c.id }}
                    className="block rounded-md border border-border bg-surface-1/60 p-3 hover:border-primary/50"
                  >
                    <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                      {c.code}
                    </div>
                    <div className="mt-0.5 text-sm font-medium">{c.title}</div>
                    <div className="mt-1">
                      <PriorityBadge value={c.priority as any} />
                    </div>
                  </Link>
                ))}
              </ResultGroup>
              <ResultGroup title="Evidence" count={data.evidence.length}>
                {data.evidence.map((f: any) => (
                  <Link
                    key={f.id}
                    to="/cases/$caseId"
                    params={{ caseId: f.case_id }}
                    className="block rounded-md border border-border bg-surface-1/60 p-3 hover:border-primary/50"
                  >
                    <div className="mono truncate text-[11px]">{f.name}</div>
                    {f.hash && (
                      <div className="mono truncate text-[10.5px] text-muted-foreground">
                        {f.hash}
                      </div>
                    )}
                    {f.ai_summary && (
                      <div className="mt-1 text-xs text-muted-foreground line-clamp-2">
                        {f.ai_summary}
                      </div>
                    )}
                  </Link>
                ))}
              </ResultGroup>
              <ResultGroup title="People" count={data.people.length}>
                {data.people.map((p: any) => (
                  <Link
                    key={p.id}
                    to="/cases/$caseId"
                    params={{ caseId: p.case_id }}
                    className="block rounded-md border border-border bg-surface-1/60 p-3 text-sm hover:border-primary/50"
                  >
                    {p.name}{" "}
                    <span className="text-muted-foreground">
                      — {p.role ?? "unknown"}
                      {p.organization ? " · " + p.organization : ""}
                    </span>
                  </Link>
                ))}
              </ResultGroup>
              <ResultGroup title="Vehicles" count={data.vehicles.length}>
                {data.vehicles.map((v: any) => (
                  <Link
                    key={v.id}
                    to="/cases/$caseId"
                    params={{ caseId: v.case_id }}
                    className="block rounded-md border border-border bg-surface-1/60 p-3 text-sm mono hover:border-primary/50"
                  >
                    {v.plate}{" "}
                    <span className="text-muted-foreground">
                      — {v.make ?? ""} {v.model ?? ""}
                    </span>
                  </Link>
                ))}
              </ResultGroup>
              <ResultGroup title="Organizations" count={data.orgs.length}>
                {data.orgs.map((o: any) => (
                  <Link
                    key={o.id}
                    to="/cases/$caseId"
                    params={{ caseId: o.case_id }}
                    className="block rounded-md border border-border bg-surface-1/60 p-3 text-sm hover:border-primary/50"
                  >
                    {o.name}{" "}
                    <span className="text-muted-foreground">
                      — {o.type ?? "org"}
                      {o.country ? " · " + o.country : ""}
                    </span>
                  </Link>
                ))}
              </ResultGroup>
            </div>
          )}
          {ran && data && Object.values(data).every((a: any) => a.length === 0) && (
            <div className="mt-6 rounded-md border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              No results for "{ran}".
            </div>
          )}
        </div>

        <aside>
          <GlassCard className="p-4">
            <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
              Saved views
            </div>
            <ul className="mt-3 space-y-2">
              {saved.map((v) => (
                <li
                  key={v.id}
                  className="flex items-center justify-between rounded-md border border-border p-2 text-sm"
                >
                  <button
                    className="min-w-0 flex-1 truncate text-left hover:text-primary"
                    onClick={() => {
                      setQ((v.query as any)?.q ?? "");
                      setRan((v.query as any)?.q ?? "");
                    }}
                  >
                    {v.name}
                  </button>
                  <button
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => del.mutate(v.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
              {saved.length === 0 && (
                <li className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  No saved views yet.
                </li>
              )}
            </ul>
          </GlassCard>
        </aside>
      </div>
    </div>
  );
}

function ResultGroup({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <GlassCard className="p-4">
      <div className="mono flex items-center justify-between text-[10.5px] uppercase tracking-wider text-muted-foreground">
        <span>{title}</span>
        <span>{count} results</span>
      </div>
      <div className="mt-3 space-y-2">{children}</div>
    </GlassCard>
  );
}
