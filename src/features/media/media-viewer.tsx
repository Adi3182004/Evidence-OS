import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GlassCard } from "@/components/shared/glass-card";
import {
  Loader2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  MessageSquarePlus,
  Trash2,
  Play,
  Pause,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import {
  listAnnotations,
  createAnnotation,
  deleteAnnotation,
  signedEvidenceUrl,
  type EvidenceRow,
  type AnnotationRow,
} from "@/lib/api";
import { supabase } from "@/integrations/supabase/client";
import { RelTime } from "@/components/shared/rel-time";
import { cn } from "@/lib/utils";

export function MediaViewer({
  open,
  onOpenChange,
  evidence,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  evidence: EvidenceRow | null;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl border-border bg-background p-0">
        {evidence ? <MediaViewerBody evidence={evidence} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function MediaViewerBody({ evidence }: { evidence: EvidenceRow }) {
  const qc = useQueryClient();
  const [url, setUrl] = useState<string | null>(null);
  const [urlErr, setUrlErr] = useState<string | null>(null);
  const [fileText, setFileText] = useState<string | null>(null);
  const [loadingText, setLoadingText] = useState(false);
  const key = ["annotations", evidence.id] as const;

  const isCsv = evidence.name.endsWith(".csv") || evidence.kind === "spreadsheet";
  const isJson = evidence.name.endsWith(".json");
  const isText =
    evidence.name.endsWith(".txt") ||
    evidence.name.endsWith(".log") ||
    (evidence.kind === "document" && !evidence.name.endsWith(".pdf"));
  const needsTextFetch = isCsv || isJson || isText;

  useEffect(() => {
    let alive = true;
    if (!evidence.storage_path) {
      setUrlErr("No file attached");
      return;
    }
    setFileText(null);
    signedEvidenceUrl(evidence.storage_path, 900)
      .then((u) => {
        if (alive) {
          setUrl(u);
          if (needsTextFetch) {
            setLoadingText(true);
            fetch(u)
              .then((r) => r.text())
              .then((t) => {
                if (alive) {
                  setFileText(t);
                  setLoadingText(false);
                }
              })
              .catch((err) => {
                if (alive) {
                  console.error(err);
                  setUrlErr("Failed to load file contents");
                  setLoadingText(false);
                }
              });
          }
        }
      })
      .catch((e) => {
        if (alive) setUrlErr(e?.message ?? "Failed to load");
      });
    return () => {
      alive = false;
    };
  }, [evidence.id, evidence.storage_path, needsTextFetch]);

  const { data: annotations = [] } = useQuery({
    queryKey: key,
    queryFn: () => listAnnotations(evidence.id),
  });

  // realtime for annotations on this evidence
  useEffect(() => {
    const ch = supabase
      .channel(`ann-${evidence.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "annotations",
          filter: `evidence_id=eq.${evidence.id}`,
        },
        () => qc.invalidateQueries({ queryKey: key }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [evidence.id, qc]);

  const create = useMutation({
    mutationFn: createAnnotation,
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e: any) => toast.error(e?.message ?? "Failed to save"),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteAnnotation(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e: any) => toast.error(e?.message ?? "Failed to delete"),
  });

  return (
    <div className="grid h-[80vh] grid-cols-[1fr_320px]">
      <div className="flex min-w-0 flex-col border-r border-border bg-surface-1">
        <DialogHeader className="border-b border-border px-4 py-3">
          <DialogTitle className="mono truncate text-xs uppercase tracking-wider text-muted-foreground">
            {evidence.kind} · {evidence.name}
          </DialogTitle>
        </DialogHeader>
        <div className="relative flex-1 overflow-hidden">
          {((!url && !urlErr) || loadingText) && (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          )}
          {urlErr && (
            <div className="flex h-full items-center justify-center text-sm text-destructive">
              {urlErr}
            </div>
          )}
          {!loadingText && url &&
            (evidence.kind === "image" ? (
              <ImageStage
                url={url}
                annotations={annotations}
                onAdd={(region, label) =>
                  create.mutate({
                    case_id: evidence.case_id,
                    evidence_id: evidence.id,
                    kind: "region",
                    region,
                    label,
                  })
                }
              />
            ) : evidence.kind === "video" ? (
              <VideoStage
                url={url}
                annotations={annotations}
                onAdd={(ms, label) =>
                  create.mutate({
                    case_id: evidence.case_id,
                    evidence_id: evidence.id,
                    kind: "frame",
                    timestamp_ms: ms,
                    label,
                  })
                }
              />
            ) : evidence.kind === "audio" ? (
              <AudioStage
                url={url}
                annotations={annotations}
                onAdd={(ms, label) =>
                  create.mutate({
                    case_id: evidence.case_id,
                    evidence_id: evidence.id,
                    kind: "time",
                    timestamp_ms: ms,
                    label,
                  })
                }
              />
            ) : evidence.kind === "pdf" || evidence.name.endsWith(".pdf") ? (
              <PdfStage url={url} />
            ) : isCsv && fileText ? (
              <CsvStage text={fileText} />
            ) : (isJson || isText) && fileText ? (
              <JsonStage text={fileText} isJson={isJson} />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground">
                <div className="mono text-xs uppercase tracking-wider">Preview not available</div>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <Download className="h-3.5 w-3.5" /> Open file
                </a>
              </div>
            ))}
        </div>
      </div>

      <aside className="flex min-h-0 flex-col">
        <div className="border-b border-border px-4 py-3">
          <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
            Annotations
          </div>
          <div className="text-sm font-medium">{annotations.length}</div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            {evidence.kind === "image" && "Drag on the image to add a region."}
            {evidence.kind === "video" && "Pause and click Mark to pin a frame."}
            {evidence.kind === "audio" && "Click Mark to pin the current time."}
            {evidence.kind === "pdf" && "Region annotations coming next — comments still work."}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {annotations.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">No annotations yet.</div>
          ) : (
            annotations.map((a) => (
              <AnnotationCard key={a.id} a={a} onDelete={() => remove.mutate(a.id)} />
            ))
          )}
        </div>
      </aside>
    </div>
  );
}

function AnnotationCard({ a, onDelete }: { a: AnnotationRow; onDelete: () => void }) {
  return (
    <div className="group border-b border-border px-4 py-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ background: a.color ?? "#22d3ee" }}
            />
            <span className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
              {a.kind}
            </span>
            {typeof a.timestamp_ms === "number" && (
              <span className="mono text-[10.5px] text-primary/80">{fmtTs(a.timestamp_ms)}</span>
            )}
          </div>
          <div className="mt-1 truncate text-sm text-foreground">{a.label ?? "(no label)"}</div>
          {a.body && (
            <div className="mt-1 line-clamp-3 text-xs text-muted-foreground">{a.body}</div>
          )}
          <div className="mono mt-1 text-[10px] text-muted-foreground">
            <RelTime iso={a.created_at} />
          </div>
        </div>
        <Button
          size="icon"
          variant="ghost"
          className="opacity-0 group-hover:opacity-100"
          onClick={onDelete}
          title="Delete"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

// ---------- Image stage: pan/zoom + drag-to-annotate ----------
function ImageStage({
  url,
  annotations,
  onAdd,
}: {
  url: string;
  annotations: AnnotationRow[];
  onAdd: (region: { x: number; y: number; w: number; h: number }, label: string) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState<{ sx: number; sy: number; x: number; y: number } | null>(null);
  const [rect, setRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [pending, setPending] = useState<{ x: number; y: number; w: number; h: number } | null>(
    null,
  );
  const [label, setLabel] = useState("");

  const onMouseDown = (e: React.MouseEvent) => {
    if (!imgRef.current) return;
    const b = imgRef.current.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width;
    const y = (e.clientY - b.top) / b.height;
    setDrag({ sx: x, sy: y, x, y });
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!drag || !imgRef.current) return;
    const b = imgRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width));
    const y = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height));
    setDrag({ ...drag, x, y });
    setRect({
      x: Math.min(drag.sx, x),
      y: Math.min(drag.sy, y),
      w: Math.abs(x - drag.sx),
      h: Math.abs(y - drag.sy),
    });
  };
  const onMouseUp = () => {
    if (rect && rect.w > 0.01 && rect.h > 0.01) setPending(rect);
    setDrag(null);
    setRect(null);
  };

  return (
    <div ref={stageRef} className="relative h-full w-full overflow-hidden bg-black">
      <div className="absolute right-3 top-3 z-20 flex items-center gap-1 rounded-md border border-border bg-background/80 p-1">
        <Button
          size="icon"
          variant="ghost"
          onClick={() => setZoom((z) => Math.max(0.25, z - 0.25))}
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </Button>
        <span className="mono w-10 text-center text-[10.5px]">{Math.round(zoom * 100)}%</span>
        <Button size="icon" variant="ghost" onClick={() => setZoom((z) => Math.min(6, z + 0.25))}>
          <ZoomIn className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </Button>
      </div>
      <div
        className="flex h-full w-full items-center justify-center"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: "center center",
          transition: drag ? "none" : "transform 0.12s ease-out",
        }}
      >
        <div
          className="relative select-none"
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={() => {
            setDrag(null);
            setRect(null);
          }}
        >
          <img
            ref={imgRef}
            src={url}
            className="max-h-[70vh] max-w-[65vw] object-contain"
            alt=""
            draggable={false}
          />
          <svg className="pointer-events-none absolute inset-0 h-full w-full">
            {annotations
              .filter((a) => a.region)
              .map((a) => {
                const r = a.region as any;
                return (
                  <g key={a.id}>
                    <rect
                      x={`${r.x * 100}%`}
                      y={`${r.y * 100}%`}
                      width={`${r.w * 100}%`}
                      height={`${r.h * 100}%`}
                      fill="none"
                      stroke={a.color ?? "#22d3ee"}
                      strokeWidth={2}
                    />
                    {a.label && (
                      <text
                        x={`${r.x * 100}%`}
                        y={`${r.y * 100}%`}
                        dy="-4"
                        fill={a.color ?? "#22d3ee"}
                        fontSize="11"
                        fontFamily="monospace"
                      >
                        {a.label}
                      </text>
                    )}
                  </g>
                );
              })}
            {rect && (
              <rect
                x={`${rect.x * 100}%`}
                y={`${rect.y * 100}%`}
                width={`${rect.w * 100}%`}
                height={`${rect.h * 100}%`}
                fill="rgba(34,211,238,0.15)"
                stroke="#22d3ee"
                strokeDasharray="4 3"
                strokeWidth={2}
              />
            )}
          </svg>
        </div>
      </div>
      {pending && (
        <div className="absolute inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 p-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            <Input
              autoFocus
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Label this region (e.g. 'suspect vehicle')"
              className="h-8"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPending(null);
                setLabel("");
              }}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                onAdd(pending, label || "Region");
                setPending(null);
                setLabel("");
              }}
            >
              Save
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Video stage ----------
function VideoStage({
  url,
  annotations,
  onAdd,
}: {
  url: string;
  annotations: AnnotationRow[];
  onAdd: (ms: number, label: string) => void;
}) {
  const vRef = useRef<HTMLVideoElement>(null);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [pending, setPending] = useState<number | null>(null);
  const [label, setLabel] = useState("");

  return (
    <div className="relative flex h-full flex-col bg-black">
      <video
        ref={vRef}
        src={url}
        controls
        className="h-full w-full flex-1 object-contain"
        onLoadedMetadata={(e) => setDur((e.currentTarget.duration || 0) * 1000)}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime * 1000)}
      />
      <div className="border-t border-border bg-background/95 p-3">
        <div className="flex items-center gap-2">
          <span className="mono text-[10.5px] text-muted-foreground">
            {fmtTs(t)} / {fmtTs(dur)}
          </span>
          <div className="relative h-2 flex-1 rounded-full bg-surface-2">
            {annotations
              .filter((a) => typeof a.timestamp_ms === "number")
              .map((a) => (
                <button
                  key={a.id}
                  title={a.label ?? ""}
                  onClick={() => {
                    if (vRef.current) vRef.current.currentTime = (a.timestamp_ms ?? 0) / 1000;
                  }}
                  className="absolute top-1/2 h-3 w-1 -translate-y-1/2 rounded-sm"
                  style={{
                    left: `${dur ? ((a.timestamp_ms ?? 0) / dur) * 100 : 0}%`,
                    background: a.color ?? "#22d3ee",
                  }}
                />
              ))}
          </div>
          <Button size="sm" variant="outline" onClick={() => setPending(t)}>
            <MessageSquarePlus className="mr-1 h-3.5 w-3.5" />
            Mark frame
          </Button>
        </div>
        {pending !== null && (
          <div className="mt-2 flex items-center gap-2">
            <span className="mono text-[10.5px] text-primary">@{fmtTs(pending)}</span>
            <Input
              autoFocus
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Label this frame"
              className="h-8"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPending(null);
                setLabel("");
              }}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                onAdd(pending, label || "Frame");
                setPending(null);
                setLabel("");
              }}
            >
              Save
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- Audio stage ----------
function AudioStage({
  url,
  annotations,
  onAdd,
}: {
  url: string;
  annotations: AnnotationRow[];
  onAdd: (ms: number, label: string) => void;
}) {
  const aRef = useRef<HTMLAudioElement>(null);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [pending, setPending] = useState<number | null>(null);
  const [label, setLabel] = useState("");

  // fake waveform bars derived from timestamp so it's stable per file
  const bars = useMemo(
    () => Array.from({ length: 96 }, (_, i) => 30 + Math.abs(Math.sin(i * 0.7 + url.length)) * 60),
    [url],
  );

  return (
    <div className="flex h-full flex-col items-stretch justify-center bg-surface-1 p-6">
      <audio
        ref={aRef}
        src={url}
        className="hidden"
        onLoadedMetadata={(e) => setDur((e.currentTarget.duration || 0) * 1000)}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime * 1000)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <GlassCard className="p-4">
        <div className="flex h-32 items-end gap-[2px]">
          {bars.map((h, i) => {
            const pct = i / bars.length;
            const active = dur ? pct <= t / dur : false;
            return (
              <div
                key={i}
                className="flex-1 rounded-sm"
                style={{
                  height: `${h}%`,
                  background: active ? "var(--gradient-primary)" : "hsl(var(--muted))",
                }}
              />
            );
          })}
        </div>
        <div className="mt-3 flex items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const a = aRef.current!;
              if (playing) {
                a.pause();
              } else {
                a.play();
              }
            }}
          >
            {playing ? (
              <Pause className="mr-1 h-3.5 w-3.5" />
            ) : (
              <Play className="mr-1 h-3.5 w-3.5" />
            )}{" "}
            {playing ? "Pause" : "Play"}
          </Button>
          <span className="mono text-[11px] text-muted-foreground">
            {fmtTs(t)} / {fmtTs(dur)}
          </span>
          <Button size="sm" onClick={() => setPending(t)}>
            <MessageSquarePlus className="mr-1 h-3.5 w-3.5" />
            Mark time
          </Button>
        </div>
        {pending !== null && (
          <div className="mt-3 flex items-center gap-2">
            <span className="mono text-[10.5px] text-primary">@{fmtTs(pending)}</span>
            <Input
              autoFocus
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Label this moment"
              className="h-8"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPending(null);
                setLabel("");
              }}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                onAdd(pending, label || "Marker");
                setPending(null);
                setLabel("");
              }}
            >
              Save
            </Button>
          </div>
        )}
        <div className="mt-4 space-y-1">
          {annotations
            .filter((a) => typeof a.timestamp_ms === "number")
            .map((a) => (
              <button
                key={a.id}
                onClick={() => {
                  if (aRef.current) aRef.current.currentTime = (a.timestamp_ms ?? 0) / 1000;
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-xs hover:bg-surface-2"
              >
                <span className="mono w-16 text-primary">{fmtTs(a.timestamp_ms ?? 0)}</span>
                <span className="truncate">{a.label ?? "(no label)"}</span>
              </button>
            ))}
        </div>
      </GlassCard>
    </div>
  );
}

// ---------- CSV stage ----------
function CsvStage({ text }: { text: string }) {
  const rows = useMemo(() => {
    return text
      .split("\n")
      .map((line) => line.split(","))
      .filter((r) => r.length > 1 || (r[0] !== undefined && r[0] !== ""));
  }, [text]);

  if (rows.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        Empty spreadsheet
      </div>
    );
  }

  const headers = rows[0];
  const dataRows = rows.slice(1);

  return (
    <div className="h-full w-full overflow-auto p-4 bg-background scrollbar-thin">
      <table className="w-full min-w-[500px] border-collapse text-left text-xs text-foreground">
        <thead>
          <tr className="border-b border-border bg-surface-2/50 font-semibold">
            {headers.map((h, i) => (
              <th key={i} className="p-3 text-muted-foreground uppercase tracking-wider mono text-[10px]">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dataRows.map((row, ri) => (
            <tr key={ri} className="border-b border-border hover:bg-surface-2/20">
              {row.map((cell, ci) => (
                <td key={ci} className="p-3 font-mono text-[11px] leading-relaxed break-all">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------- JSON/Text stage ----------
function JsonStage({ text, isJson }: { text: string; isJson: boolean }) {
  const formatted = useMemo(() => {
    if (!isJson) return text;
    try {
      return JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      return text;
    }
  }, [text, isJson]);

  return (
    <div className="h-full w-full overflow-auto p-4 bg-background scrollbar-thin">
      <pre className="font-mono text-xs text-foreground whitespace-pre-wrap leading-relaxed select-all">
        {formatted}
      </pre>
    </div>
  );
}

// ---------- PDF stage (iframe preview) ----------
function PdfStage({ url }: { url: string }) {
  return <iframe src={url} title="PDF preview" className="h-full w-full bg-white" />;
}

function fmtTs(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  const cs = Math.floor((ms % 1000) / 10);
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}
