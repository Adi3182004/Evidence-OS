import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  Search,
  AlertCircle,
  Waypoints,
  RefreshCcw,
  Sparkles,
  Check,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { GraphCanvas } from "@/features/graph/graph-canvas";
import type { GraphNode, GraphEdge } from "@/lib/types";
import { pythonClient, type EntityCandidate } from "@/lib/python-engine-client";

function getNodePrefix(type: string): string {
  const t = type.toLowerCase();
  if (t === "person" || t === "people") return "p-";
  if (t === "organization" || t === "org" || t === "orgs") return "o-";
  if (t === "vehicle" || t === "vehicles") return "v-";
  if (t === "location" || t === "locations") return "l-";
  return "";
}
import { toast } from "sonner";

export const Route = createFileRoute("/graph")({
  head: () => ({ meta: [{ title: "Knowledge Graph · EVIDENCE OS" }] }),
  component: GlobalGraphPage,
});

function GlobalGraphPage() {
  const [q, setQ] = useState("");
  const [caseFilter, setCaseFilter] = useState<string>("all");
  const [resolving, setResolving] = useState(false);

  const { data: cases = [] } = useQuery({
    queryKey: ["cases-list-minimal"],
    queryFn: async () => {
      const { data } = await supabase
        .from("cases")
        .select("id,code,title")
        .order("updated_at", { ascending: false });
      return data ?? [];
    },
  });

  // Fetch locations for map thumbnail in graph canvas
  const { data: caseLocations = [] } = useQuery({
    queryKey: ["graph-locations", caseFilter],
    queryFn: async () => {
      if (caseFilter === "all") return [];
      const { data } = await supabase
        .from("locations")
        .select("id,name,lat,lng")
        .eq("case_id", caseFilter)
        .not("lat", "is", null)
        .limit(20);
      return data ?? [];
    },
    enabled: caseFilter !== "all",
  });

  // Query entity resolution candidates

  const { data: candidates = [] as EntityCandidate[], refetch: refetchCandidates } = useQuery({
    queryKey: ["entity-candidates", caseFilter],
    queryFn: async () => {
      if (caseFilter === "all") return [];
      const client = supabase as unknown as import("@supabase/supabase-js").SupabaseClient<{
        public: {
          Tables: {
            entity_resolution_candidates: {
              Row: EntityCandidate;
            };
          };
        };
      }>;
      const { data, error } = await client
        .from("entity_resolution_candidates")
        .select("*")
        .eq("case_id", caseFilter)
        .eq("decision", "pending");
      if (error) throw error;
      return data ?? [];
    },
    enabled: caseFilter !== "all",
  });

  // Build graph from real entity tables
  const {
    data: graphData,
    isLoading,
    error,
    refetch: refetchGraph,
  } = useQuery({
    queryKey: ["global-graph", caseFilter],
    queryFn: async () => {
      const caseIds =
        caseFilter === "all"
          ? ((await supabase.from("cases").select("id")).data?.map((c) => c.id) ?? [])
          : [caseFilter];

      const [peopleRes, orgsRes, vehiclesRes, locsRes, relsRes] = await Promise.all([
        supabase
          .from("people")
          .select("id,name,risk,organization,case_id")
          .in("case_id", caseIds)
          .limit(100),
        supabase
          .from("organizations")
          .select("id,name,risk,type,case_id")
          .in("case_id", caseIds)
          .limit(100),
        supabase
          .from("vehicles")
          .select("id,plate,make,model,case_id")
          .in("case_id", caseIds)
          .limit(50),
        supabase.from("locations").select("id,name,case_id").in("case_id", caseIds).limit(50),
        supabase.from("relationships").select("*").in("case_id", caseIds).limit(200),
      ]);

      const nodes: GraphNode[] = [
        ...(peopleRes.data ?? []).map((p) => ({
          id: `p-${p.id}`,
          label: p.name,
          kind: "person" as const,
          risk: p.risk ?? undefined,
          meta: { case_id: p.case_id, org: p.organization ?? "" },
        })),
        ...(orgsRes.data ?? []).map((o) => ({
          id: `o-${o.id}`,
          label: o.name,
          kind: "org" as const,
          risk: o.risk ?? undefined,
          meta: { case_id: o.case_id, type: o.type ?? "" },
        })),
        ...(vehiclesRes.data ?? []).map((v) => ({
          id: `v-${v.id}`,
          label: `${v.make ?? ""} ${v.model ?? ""} — ${v.plate}`.trim(),
          kind: "vehicle" as const,
          meta: { case_id: v.case_id },
        })),
        ...(locsRes.data ?? []).map((l) => ({
          id: `l-${l.id}`,
          label: l.name,
          kind: "location" as const,
          meta: { case_id: l.case_id },
        })),
      ];

      // Add auto-edges from organizations (person → org)
      const autoEdges: GraphEdge[] = (peopleRes.data ?? [])
        .filter((p) => p.organization)
        .flatMap((p) => {
          const matchOrg = (orgsRes.data ?? []).find(
            (o) => o.name === p.organization && o.case_id === p.case_id,
          );
          if (!matchOrg) return [];
          return [
            {
              id: `ae-${p.id}-${matchOrg.id}`,
              source: `p-${p.id}`,
              target: `o-${matchOrg.id}`,
              label: "member of",
            },
          ];
        });

      const edges: GraphEdge[] = [
        ...autoEdges,
        ...(relsRes.data ?? []).map((r) => ({
          id: r.id,
          source: `${getNodePrefix(r.source_type)}${r.source_id}`,
          target: `${getNodePrefix(r.target_type)}${r.target_id}`,
          label: r.label ?? "related to",
        })),
      ];

      return { nodes, edges };
    },
    staleTime: 60_000,
  });

  const handleRunResolution = async () => {
    if (caseFilter === "all") return;
    setResolving(true);
    const toastId = toast.loading("Invoking Entity Resolution engine...");
    try {
      await pythonClient.resolveEntities(caseFilter);
      toast.success("Entity Resolution successfully completed.", { id: toastId });
      refetchCandidates();
      refetchGraph();
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      toast.error(`Entity Resolution failed: ${errMsg}`, { id: toastId });
    } finally {
      setResolving(false);
    }
  };

  const handleDecideCandidate = async (candidateId: string, decision: "merged" | "rejected") => {
    const toastId = toast.loading(
      `Recording candidate ${decision === "merged" ? "merging" : "rejection"}...`,
    );
    try {
      await pythonClient.decideEntityCandidate(candidateId, decision);
      toast.success(
        `Candidate duplicate successfully ${decision === "merged" ? "merged" : "rejected"}.`,
        { id: toastId },
      );
      refetchCandidates();
      refetchGraph();
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to record decision: ${errMsg}`, { id: toastId });
    }
  };

  const filteredNodes = useMemo(() => {
    if (!graphData) return [];
    if (!q) return graphData.nodes;
    return graphData.nodes.filter((n) => n.label.toLowerCase().includes(q.toLowerCase()));
  }, [graphData, q]);

  const filteredEdges = useMemo(() => {
    if (!graphData) return [];
    const nodeIds = new Set(filteredNodes.map((n) => n.id));
    return graphData.edges.filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target));
  }, [graphData, filteredNodes]);

  return (
    <div>
      <PageHeader
        eyebrow="Entity Intelligence"
        title="Knowledge graph"
        description="Interactive visualization of people, organizations, vehicles, communications, and events across the case corpus."
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter nodes…"
            className="h-8 w-56 pl-8"
          />
        </div>
        <Select value={caseFilter} onValueChange={setCaseFilter}>
          <SelectTrigger className="h-8 w-48">
            <SelectValue placeholder="All cases" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All cases</SelectItem>
            {cases.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.code} — {c.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {caseFilter !== "all" && (
          <Button
            size="sm"
            variant="outline"
            onClick={handleRunResolution}
            disabled={resolving}
            className="gap-1.5 h-8 bg-surface-2 hover:bg-surface-3 text-[11px]"
          >
            <RefreshCcw className={`h-3.5 w-3.5 ${resolving ? "animate-spin" : ""}`} />
            Run Entity Resolution
          </Button>
        )}

        <span className="ml-auto mono text-[11px] text-muted-foreground">
          {isLoading ? "loading…" : `${filteredNodes.length} nodes · ${filteredEdges.length} edges`}
        </span>
      </div>

      <div className="p-6">
        {isLoading && (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Building graph…
          </div>
        )}
        {error && (
          <GlassCard className="p-6 text-center">
            <AlertCircle className="mx-auto h-5 w-5 text-destructive mb-2" />
            <p className="text-sm text-destructive">{(error as Error).message}</p>
          </GlassCard>
        )}
        {!isLoading && !error && filteredNodes.length === 0 && (
          <GlassCard className="p-12 text-center">
            <Waypoints className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
            <h3 className="text-base font-semibold">No entities yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Add people, organizations, vehicles, and locations inside case workspaces to populate
              the graph.
            </p>
            <Button className="mt-4" asChild>
              <Link to="/cases">Open cases</Link>
            </Button>
          </GlassCard>
        )}
        {!isLoading && filteredNodes.length > 0 && (
          <div className="space-y-6">
            <div className="h-[600px] border border-amber-900/40 rounded-lg overflow-hidden" style={{boxShadow: "0 4px 40px rgba(0,0,0,0.5)"}}>
              <GraphCanvas
                nodes={filteredNodes}
                edges={filteredEdges}
                caseId={caseFilter !== "all" ? caseFilter : undefined}
                caseLocations={caseLocations}
              />
            </div>

            {caseFilter !== "all" && candidates.length > 0 && (
              <GlassCard className="p-6" glow>
                <h3 className="font-semibold text-sm flex items-center gap-1.5 mb-4">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Duplicate Entity Candidates ({candidates.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {candidates.map((cand) => (
                    <div
                      key={cand.id}
                      className="p-3 border border-border rounded bg-surface-2/40 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="mono text-[10px] uppercase text-muted-foreground bg-surface-3 px-1.5 py-0.5 rounded">
                            {cand.entity_a_kind}
                          </span>
                          <span className="mono text-[11px] text-success font-semibold">
                            {Math.round((cand.match_score ?? 0) * 100)}% Match
                          </span>
                        </div>
                        <div className="mt-2 space-y-1">
                          <div className="text-xs font-semibold flex items-center justify-between">
                            <span className="text-muted-foreground">Entity A:</span>
                            <span className="text-foreground">{cand.entity_a_label}</span>
                          </div>
                          <div className="text-xs font-semibold flex items-center justify-between">
                            <span className="text-muted-foreground">Entity B:</span>
                            <span className="text-foreground">{cand.entity_b_label}</span>
                          </div>
                        </div>
                        {cand.signals && cand.signals.length > 0 && (
                          <div className="mt-3 text-[10.5px] text-muted-foreground space-y-1">
                            <div className="font-medium text-[9px] uppercase tracking-wider">
                              Matching Signals:
                            </div>
                            {cand.signals.map((sig, index: number) => (
                              <div key={index} className="flex items-center gap-1">
                                <span className="h-1 w-1 rounded-full bg-success" />
                                <span>{sig.reason || sig.type || "Fuzzy match similarity"}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="mt-4 pt-3 border-t border-border flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDecideCandidate(cand.id, "rejected")}
                          className="h-7 text-xs text-destructive hover:bg-destructive/10"
                        >
                          <X className="h-3 w-3 mr-1" />
                          Reject
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDecideCandidate(cand.id, "merged")}
                          className="h-7 text-xs text-success hover:bg-success/10 border-success/30 hover:border-success/50"
                        >
                          <Check className="h-3 w-3 mr-1" />
                          Resolve (Merge)
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
