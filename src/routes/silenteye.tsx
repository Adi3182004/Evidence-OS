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
import {
  Loader2,
  Eye,
  Video,
  Camera,
  AlertCircle,
  Play,
  Clock,
  Car,
  User,
  Package,
  Filter,
  ExternalLink,
  Zap,
  RefreshCcw,
  Sparkles,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { RelTime } from "@/components/shared/rel-time";
import { pythonClient } from "@/lib/python-engine-client";
import { toast } from "sonner";

export const Route = createFileRoute("/silenteye")({
  head: () => ({ meta: [{ title: "SilentEye · EVIDENCE OS" }] }),
  component: SilentEyePage,
});

type Detection = {
  id: string;
  evidence_id: string;
  case_id: string;
  kind: "face" | "object" | "license_plate";
  label: string;
  confidence: number;
  bbox: { x: number; y: number; w: number; h: number } | null;
  created_at: string;
  evidence?: { name: string; kind: string; storage_path: string | null };
};

const KIND_ICONS: Record<Detection["kind"], React.ElementType> = {
  face: User,
  object: Package,
  license_plate: Car,
};

const LABEL_ICONS: Record<string, React.ElementType> = {
  person: User,
  car: Car,
  truck: Car,
  vehicle: Car,
  face: User,
};

function SilentEyePage() {
  const [caseFilter, setCaseFilter] = useState<string>("all");
  const [kindFilter, setKindFilter] = useState<string>("all");
  const [minConf, setMinConf] = useState<number>(50);
  const [processingMap, setProcessingMap] = useState<Record<string, boolean>>({});
  type VideoMetadata = {
    width?: number;
    height?: number;
    fps?: number;
    duration_seconds?: number;
    duration?: number;
  };
  type SelectedVideoResult = {
    fileName?: string;
    evidenceId?: string;
    cached?: boolean;
    metadata?: VideoMetadata | null;
    keyframes?: import("@/lib/python-engine-client").Keyframe[];
    scene_change_count?: number;
  };
  const [selectedVideoResult, setSelectedVideoResult] = useState<SelectedVideoResult | null>(null);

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
    data: detections = [],
    isLoading,
    error,
    refetch: refetchDetections,
  } = useQuery({
    queryKey: ["detections", caseFilter, kindFilter],
    queryFn: async () => {
      let q = supabase
        .from("detections")
        .select("*, evidence(name,kind,storage_path)")
        .order("created_at", { ascending: false })
        .limit(500);
      if (caseFilter !== "all") q = q.eq("case_id", caseFilter);
      if (kindFilter !== "all") q = q.eq("kind", kindFilter);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as Detection[];
    },
  });

  type VideoEvidenceItem = {
    id: string;
    name: string;
    case_id: string;
    size: number | null;
    created_at: string;
    ai_summary: string | null;
    processing: string | null;
    metadata: import("@/integrations/supabase/types").Json;
  };
  const { data: videoEvidence = [] as VideoEvidenceItem[], refetch: refetchVideo } = useQuery({
    queryKey: ["video-evidence", caseFilter],
    queryFn: async () => {
      const client = supabase as unknown as import("@supabase/supabase-js").SupabaseClient<{
        public: {
          Tables: {
            evidence: {
              Row: {
                id: string;
                name: string;
                case_id: string;
                size: number | null;
                created_at: string;
                ai_summary: string | null;
                processing: string | null;
                metadata: import("@/integrations/supabase/types").Json;
                kind: string;
              };
            };
          };
        };
      }>;
      let q = client
        .from("evidence")
        .select("id,name,case_id,size,created_at,ai_summary,processing,metadata")
        .eq("kind", "video");
      if (caseFilter !== "all") q = q.eq("case_id", caseFilter);
      const { data } = await q.order("created_at", { ascending: false }).limit(50);
      return data ?? [];
    },
  });

  const handleProcessVideo = async (evidenceId: string) => {
    setProcessingMap((prev) => ({ ...prev, [evidenceId]: true }));
    const toastId = toast.loading("Invoking frame extraction and scene detection pipeline...");
    try {
      const res = await pythonClient.processVideo(evidenceId);
      setSelectedVideoResult({
        evidenceId,
        fileName: videoEvidence.find((v) => v.id === evidenceId)?.name || "Video",
        ...res,
      });
      toast.success("Video processed successfully.", { id: toastId });
      refetchVideo();
      refetchDetections();
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      toast.error(`Video processing failed: ${errMsg}`, { id: toastId });
    } finally {
      setProcessingMap((prev) => ({ ...prev, [evidenceId]: false }));
    }
  };

  const filtered = detections.filter((d) => d.confidence * 100 >= minConf);

  const byLabel = filtered.reduce<Record<string, number>>((acc, d) => {
    acc[d.label] = (acc[d.label] ?? 0) + 1;
    return acc;
  }, {});
  const topLabels = Object.entries(byLabel)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8);

  return (
    <div>
      <PageHeader
        eyebrow="SilentEye"
        title="Video & visual intelligence"
        description="AI-detected objects, faces, and license plates across all visual evidence. Analysis powered by Gemini Vision."
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
        <Select value={caseFilter} onValueChange={setCaseFilter}>
          <SelectTrigger className="h-8 w-52">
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
        <Select value={kindFilter} onValueChange={setKindFilter}>
          <SelectTrigger className="h-8 w-40">
            <SelectValue placeholder="All kinds" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All kinds</SelectItem>
            <SelectItem value="object">Objects</SelectItem>
            <SelectItem value="face">Faces</SelectItem>
            <SelectItem value="license_plate">License plates</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="mono text-[10.5px] text-muted-foreground">Min confidence:</span>
          <input
            type="range"
            min={0}
            max={95}
            step={5}
            value={minConf}
            onChange={(e) => setMinConf(Number(e.target.value))}
            className="w-24 accent-primary"
          />
          <span className="mono text-[11px] text-muted-foreground">{minConf}%</span>
        </div>
        <span className="ml-auto mono text-[11px] text-muted-foreground">
          {isLoading ? "loading…" : `${filtered.length} detections`}
        </span>
      </div>

      <div className="p-6 space-y-6">
        {isLoading && (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading detections…
          </div>
        )}

        {error && (
          <GlassCard className="p-6 text-center">
            <AlertCircle className="mx-auto h-5 w-5 text-destructive mb-2" />
            <p className="text-sm text-destructive">{(error as Error).message}</p>
          </GlassCard>
        )}

        {!isLoading && !error && detections.length === 0 && (
          <GlassCard className="p-12 text-center">
            <Eye className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
            <h3 className="text-base font-semibold">No detections yet</h3>
            <p className="mt-1 max-w-md mx-auto text-sm text-muted-foreground">
              Upload image or video evidence inside a case workspace, then click "Detect" on each
              file to run AI object/face/license-plate detection.
            </p>
            <Button className="mt-4" asChild>
              <Link to="/cases">Open cases</Link>
            </Button>
          </GlassCard>
        )}

        {!isLoading && filtered.length > 0 && (
          <>
            {/* Stats */}
            <div className="grid gap-3 md:grid-cols-4">
              {[
                { label: "Detections", value: filtered.length, icon: Eye, color: "text-primary" },
                {
                  label: "Objects",
                  value: filtered.filter((d) => d.kind === "object").length,
                  icon: Package,
                  color: "text-muted-foreground",
                },
                {
                  label: "Faces",
                  value: filtered.filter((d) => d.kind === "face").length,
                  icon: User,
                  color: "text-muted-foreground",
                },
                {
                  label: "Plates",
                  value: filtered.filter((d) => d.kind === "license_plate").length,
                  icon: Car,
                  color: "text-muted-foreground",
                },
              ].map((s) => (
                <GlassCard key={s.label} className="p-4">
                  <div className="flex items-center gap-2">
                    <s.icon className={`h-4 w-4 ${s.color}`} />
                    <span className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                      {s.label}
                    </span>
                  </div>
                  <div className="mono mt-1 text-2xl font-semibold">{s.value}</div>
                </GlassCard>
              ))}
            </div>

            {/* Top detected labels */}
            <GlassCard className="p-4" glow>
              <div className="mono mb-3 text-[10.5px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Zap className="h-3 w-3 text-primary" /> Top detected classes
              </div>
              <div className="flex flex-wrap gap-2">
                {topLabels.map(([label, count]) => {
                  const Icon = LABEL_ICONS[label.toLowerCase()] ?? Package;
                  return (
                    <div
                      key={label}
                      className="flex items-center gap-2 rounded-md border border-border bg-surface-1 px-3 py-2"
                    >
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium capitalize">{label}</span>
                      <span className="mono text-xs text-primary">{count}×</span>
                    </div>
                  );
                })}
              </div>
            </GlassCard>

            {/* Video evidence */}
            {videoEvidence.length > 0 && (
              <div>
                <div className="mono mb-3 text-[10.5px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Video className="h-3 w-3" /> Video evidence ({videoEvidence.length})
                </div>
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {videoEvidence.map((v) => (
                    <GlassCard key={v.id} className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-surface-2">
                          <Video className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">{v.name}</div>
                          <div className="mono text-[10px] text-muted-foreground">
                            {v.processing ?? "uploaded"} · <RelTime iso={v.created_at} />
                          </div>
                        </div>
                      </div>
                      {v.ai_summary && (
                        <p className="mt-2 text-xs text-muted-foreground line-clamp-2">
                          {v.ai_summary}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 mt-3 pt-2 border-t border-border">
                        <Link to="/cases/$caseId" params={{ caseId: v.case_id }} className="flex-1">
                          <Button size="sm" variant="ghost" className="w-full h-7 gap-1 text-xs">
                            <ExternalLink className="h-3 w-3" /> Open in case
                          </Button>
                        </Link>
                        {v.processing !== "completed" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleProcessVideo(v.id)}
                            disabled={processingMap[v.id]}
                            className="h-7 text-xs flex-1 gap-1"
                          >
                            <RefreshCcw
                              className={`h-3 w-3 ${processingMap[v.id] ? "animate-spin" : ""}`}
                            />
                            Process
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              // If already processed, show cached keyframes structure (metadata is stored in v.metadata)
                              setSelectedVideoResult({
                                fileName: v.name,
                                cached: true,
                                metadata: v.metadata as VideoMetadata,
                              });
                            }}
                            className="h-7 text-xs flex-1 gap-1"
                          >
                            <Eye className="h-3 w-3" />
                            View frames
                          </Button>
                        )}
                      </div>
                    </GlassCard>
                  ))}
                </div>

                {/* Selected Video Keyframes Drawer */}
                {selectedVideoResult && (
                  <GlassCard className="p-6 mt-4 border-l-4 border-l-primary" glow>
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="font-semibold text-sm flex items-center gap-1.5 text-primary">
                          <Video className="h-4 w-4" />
                          SilentEye Keyframe Analysis: {selectedVideoResult.fileName}
                        </h3>
                        {selectedVideoResult.metadata && (
                          <div className="flex items-center gap-3 mt-1 text-[11px] text-muted-foreground mono">
                            <span>
                              Resolution: {selectedVideoResult.metadata.width}×
                              {selectedVideoResult.metadata.height}
                            </span>
                            <span>•</span>
                            <span>FPS: {selectedVideoResult.metadata.fps}</span>
                            <span>•</span>
                            <span>
                              Duration:{" "}
                              {selectedVideoResult.metadata.duration_seconds ||
                                selectedVideoResult.metadata.duration}
                              s
                            </span>
                            {selectedVideoResult.scene_change_count !== undefined && (
                              <>
                                <span>•</span>
                                <span className="text-warning font-semibold">
                                  Scene Changes: {selectedVideoResult.scene_change_count}
                                </span>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedVideoResult(null)}
                        className="h-7 px-2 text-xs hover:bg-surface-3"
                      >
                        Close
                      </Button>
                    </div>

                    {selectedVideoResult.cached ? (
                      <div className="text-center py-6 text-xs text-muted-foreground bg-surface-2/30 rounded border border-border">
                        <Sparkles className="mx-auto h-5 w-5 text-primary/70 mb-1" />
                        This video has already been fully processed. Check Case details or view
                        detections list.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3 max-h-80 overflow-y-auto pr-1">
                        {selectedVideoResult.keyframes?.map((kf, i: number) => (
                          <div
                            key={i}
                            className={`p-1.5 rounded border flex flex-col justify-between ${
                              kf.is_scene_change
                                ? "border-warning bg-warning/5"
                                : "border-border bg-surface-2/40"
                            }`}
                          >
                            <img
                              src={kf.thumbnail_base64}
                              alt={`Frame ${kf.frame_index}`}
                              className="w-full h-16 object-cover rounded"
                            />
                            <div className="mt-1 flex items-center justify-between text-[9px] mono text-muted-foreground">
                              <span>t={kf.timestamp}s</span>
                              {kf.is_scene_change && (
                                <span className="text-warning font-semibold font-sans">Scene</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </GlassCard>
                )}
              </div>
            )}

            {/* Detection log */}
            <GlassCard className="overflow-hidden">
              <div className="border-b border-border px-4 py-2.5 mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                Detection log
              </div>
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-surface-1/60">
                  <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3 text-left font-medium">Label</th>
                    <th className="px-4 py-3 text-left font-medium">Kind</th>
                    <th className="px-4 py-3 text-left font-medium">Confidence</th>
                    <th className="px-4 py-3 text-left font-medium">Evidence</th>
                    <th className="px-4 py-3 text-right font-medium">Detected</th>
                    <th className="px-4 py-3 text-right font-medium"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.slice(0, 100).map((d) => {
                    const Icon = KIND_ICONS[d.kind] ?? Package;
                    const conf = Math.round(d.confidence * 100);
                    return (
                      <tr key={d.id} className="hover:bg-surface-1/60 transition">
                        <td className="px-4 py-2.5 font-medium capitalize">{d.label}</td>
                        <td className="px-4 py-2.5">
                          <span className="mono flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider text-muted-foreground">
                            <Icon className="h-3 w-3" /> {d.kind.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-3">
                              <div
                                className="h-full"
                                style={{
                                  width: `${conf}%`,
                                  background:
                                    conf >= 80
                                      ? "oklch(0.72 0.16 155)"
                                      : conf >= 60
                                        ? "oklch(0.78 0.16 75)"
                                        : "oklch(0.68 0.02 260)",
                                }}
                              />
                            </div>
                            <span
                              className={`mono text-xs ${conf >= 80 ? "text-success" : conf >= 60 ? "text-warning" : "text-muted-foreground"}`}
                            >
                              {conf}%
                            </span>
                          </div>
                        </td>
                        <td className="mono px-4 py-2.5 text-xs text-muted-foreground truncate max-w-[180px]">
                          {d.evidence?.name ?? d.evidence_id.slice(0, 8)}
                        </td>
                        <td className="mono px-4 py-2.5 text-right text-xs text-muted-foreground">
                          <RelTime iso={d.created_at} />
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <Link to="/cases/$caseId" params={{ caseId: d.case_id }}>
                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0">
                              <ExternalLink className="h-3 w-3" />
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </GlassCard>
          </>
        )}
      </div>
    </div>
  );
}
