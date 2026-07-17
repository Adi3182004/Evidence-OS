import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, MapPin, AlertCircle, Map, Navigation, Globe } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { RelTime } from "@/components/shared/rel-time";

export const Route = createFileRoute("/geospatial")({
  head: () => ({ meta: [{ title: "Geospatial Intelligence · EVIDENCE OS" }] }),
  component: GeospatialPage,
});

type LocationPoint = {
  id: string;
  name: string;
  lat: number | null;
  lng: number | null;
  description: string | null;
  case_id: string;
  case_code?: string;
};

type TimelineGeo = {
  id: string;
  title: string;
  location: string | null;
  ts: string;
  case_id: string;
  kind: string;
};

function GeospatialPage() {
  const [caseFilter, setCaseFilter] = useState<string>("all");
  const [selected, setSelected] = useState<LocationPoint | null>(null);
  const [focusedPoint, setFocusedPoint] = useState<LocationPoint | null>(null);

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

  const {
    data: locations = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["geospatial-locations", caseFilter],
    queryFn: async () => {
      let q = supabase.from("locations").select("*, cases(code)");
      if (caseFilter !== "all") q = q.eq("case_id", caseFilter);
      const { data, error } = await q.limit(200);
      if (error) throw error;
      return (data ?? []).map((l: any) => ({
        ...l,
        case_code: l.cases?.code,
      })) as LocationPoint[];
    },
  });

  const { data: tlLocations = [] } = useQuery({
    queryKey: ["geospatial-timeline", caseFilter],
    queryFn: async () => {
      let q = supabase
        .from("timeline_events")
        .select("id,title,location,ts,case_id,kind")
        .not("location", "is", null)
        .neq("location", "");
      if (caseFilter !== "all") q = q.eq("case_id", caseFilter);
      const { data } = await q.order("ts", { ascending: false }).limit(100);
      return (data ?? []) as TimelineGeo[];
    },
  });

  // Points with coordinates
  const geoPoints = locations.filter((l) => l.lat != null && l.lng != null);
  // Locations without coordinates (named only)
  const namedLocations = locations.filter((l) => l.lat == null || l.lng == null);

  // Build map src — focuses on selected point if available, else shows all
  const mapSrc = focusedPoint?.lat != null
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${(focusedPoint.lng! - 0.08).toFixed(5)},${(focusedPoint.lat! - 0.06).toFixed(5)},${(focusedPoint.lng! + 0.08).toFixed(5)},${(focusedPoint.lat! + 0.06).toFixed(5)}&layer=mapnik&marker=${focusedPoint.lat},${focusedPoint.lng}`
    : geoPoints.length > 0
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${Math.min(...geoPoints.map((p) => p.lng!)) - 1},${Math.min(...geoPoints.map((p) => p.lat!)) - 1},${Math.max(...geoPoints.map((p) => p.lng!)) + 1},${Math.max(...geoPoints.map((p) => p.lat!)) + 1}&layer=mapnik`
    : null;

  return (
    <div>
      <PageHeader
        eyebrow="Geospatial Intelligence"
        title="Location intelligence"
        description="Plot evidence locations, movement routes, and event geography across investigations."
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
        <Select value={caseFilter} onValueChange={setCaseFilter}>
          <SelectTrigger className="h-8 w-52">
            <SelectValue placeholder="All cases" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All cases</SelectItem>
            {cases.map((c: any) => (
              <SelectItem key={c.id} value={c.id}>
                {c.code} — {c.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="ml-auto mono text-[11px] text-muted-foreground">
          {isLoading
            ? "loading…"
            : `${locations.length} locations · ${tlLocations.length} events with location`}
        </span>
      </div>

      <div className="grid gap-4 p-6 lg:grid-cols-[1fr_320px]">
        {/* Map panel */}
        <div className="space-y-4">
          {isLoading && (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading location data…
            </div>
          )}
          {error && (
            <GlassCard className="p-6 text-center">
              <AlertCircle className="mx-auto h-5 w-5 text-destructive mb-2" />
              <p className="text-sm text-destructive">{(error as Error).message}</p>
            </GlassCard>
          )}

          {/* Embedded OSM map for geopoints */}
          {!isLoading && geoPoints.length > 0 && mapSrc && (
            <GlassCard className="overflow-hidden p-0" glow>
              <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
                <Globe className="h-4 w-4 text-primary" />
                <span className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground flex-1">
                  {focusedPoint ? `Focused: ${focusedPoint.name}` : `Map view · ${geoPoints.length} coordinates`}
                </span>
                {focusedPoint && (
                  <button
                    onClick={() => setFocusedPoint(null)}
                    className="mono text-[10px] text-muted-foreground hover:text-foreground transition"
                  >
                    ✕ Reset view
                  </button>
                )}
              </div>
              <iframe
                key={mapSrc}
                src={mapSrc}
                width="100%"
                height="420"
                style={{ border: 0 }}
                title="Evidence Location Map"
                className="bg-surface-1"
              />
              {focusedPoint && (
                <div className="border-t border-border px-4 py-2 flex items-center gap-3">
                  <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                  <div className="min-w-0 flex-1">
                    <span className="font-medium text-sm">{focusedPoint.name}</span>
                    <span className="mono ml-2 text-[10.5px] text-muted-foreground">{focusedPoint.lat?.toFixed(5)}, {focusedPoint.lng?.toFixed(5)}</span>
                  </div>
                </div>
              )}
            </GlassCard>
          )}

          {/* Grid of named locations (no coordinates) */}
          {!isLoading && locations.length === 0 && (
            <GlassCard className="p-12 text-center">
              <Map className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
              <h3 className="text-base font-semibold">No locations recorded</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Add locations inside case workspaces. Include lat/lng coordinates to plot them on
                the map.
              </p>
              <Button className="mt-4" asChild>
                <Link to="/cases">Open cases</Link>
              </Button>
            </GlassCard>
          )}

          {/* Coordinate points list */}
          {geoPoints.length > 0 && (
            <GlassCard className="overflow-hidden">
              <div className="border-b border-border px-4 py-2.5 mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                Coordinate points
              </div>
              <div className="divide-y divide-border">
                {geoPoints.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setSelected(p);
                      setFocusedPoint(p);
                    }}
                    className={`w-full flex items-start gap-3 p-4 text-left transition hover:bg-surface-1/60 ${
                      selected?.id === p.id ? "bg-primary/5 border-l-2 border-l-primary" : ""
                    }`}
                  >
                    <MapPin className={`mt-0.5 h-4 w-4 shrink-0 ${selected?.id === p.id ? "text-primary" : "text-muted-foreground"}`} />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-sm">{p.name}</div>
                      <div className="mono text-[10.5px] text-primary mt-0.5">
                        {p.lat?.toFixed(5)}, {p.lng?.toFixed(5)}
                      </div>
                      {p.description && (
                        <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{p.description}</div>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {p.case_code && (
                        <span className="mono text-[10px] uppercase tracking-wider text-primary">{p.case_code}</span>
                      )}
                      <span className="mono text-[9px] text-muted-foreground">Click to focus</span>
                    </div>
                  </button>
                ))}
              </div>
            </GlassCard>
          )}

          {/* Named locations without coordinates */}
          {namedLocations.length > 0 && (
            <GlassCard className="overflow-hidden">
              <div className="border-b border-border px-4 py-2.5 mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                Named locations (no coordinates — add lat/lng to plot)
              </div>
              <div className="divide-y divide-border">
                {namedLocations.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 p-4">
                    <Navigation className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-sm">{p.name}</div>
                      {p.description && (
                        <div className="text-xs text-muted-foreground mt-0.5">{p.description}</div>
                      )}
                    </div>
                    {p.case_code && (
                      <span className="mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        {p.case_code}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </GlassCard>
          )}
        </div>

        {/* Side panel */}
        <div className="space-y-4">
          {/* Selected location detail */}
          {selected && (
            <GlassCard className="p-4" glow>
              <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground mb-2">
                Selected location
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <div className="font-semibold">{selected.name}</div>
                  {selected.description && (
                    <div className="text-sm text-muted-foreground mt-1">{selected.description}</div>
                  )}
                  {selected.lat != null && (
                    <div className="mono text-xs text-muted-foreground mt-2">
                      {selected.lat.toFixed(6)}, {selected.lng?.toFixed(6)}
                    </div>
                  )}
                  {selected.case_id && (
                    <Link
                      to="/cases/$caseId"
                      params={{ caseId: selected.case_id }}
                      className="mono mt-2 block text-[10.5px] uppercase tracking-wider text-primary hover:underline"
                    >
                      Open case →
                    </Link>
                  )}
                </div>
              </div>
            </GlassCard>
          )}

          {/* Timeline events with locations */}
          <GlassCard className="p-4">
            <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground mb-3">
              Timeline events with location ({tlLocations.length})
            </div>
            {tlLocations.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No timeline events have location data yet.
              </p>
            ) : (
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {tlLocations.map((t) => (
                  <div key={t.id} className="rounded-md border border-border bg-surface-1/60 p-2.5">
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium line-clamp-1">{t.title}</div>
                        <div className="mono text-[10px] text-primary mt-0.5">{t.location}</div>
                        <div className="mono text-[10px] text-muted-foreground mt-0.5">
                          <RelTime iso={t.ts} />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          {/* Stats */}
          <GlassCard className="p-4">
            <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground mb-3">
              Summary
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total locations</span>
                <span className="mono font-medium">{locations.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">With coordinates</span>
                <span className="mono font-medium text-success">{geoPoints.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Named only</span>
                <span className="mono font-medium text-muted-foreground">
                  {namedLocations.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Events with location</span>
                <span className="mono font-medium">{tlLocations.length}</span>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
