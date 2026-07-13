import { RelTime } from "@/components/shared/rel-time";
import { useState } from "react";
import { MediaViewer } from "@/features/media/media-viewer";
import {
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  FileSpreadsheet,
  FileArchive,
  Mail,
  ScrollText,
  File as FileIcon,
  Bookmark,
  Eye,
} from "lucide-react";
import type { EvidenceFile, FileKind } from "@/lib/types";
import { EvidenceStatusBadge, ProcessingBadge } from "@/components/shared/badges";
import { bytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { EvidenceRow } from "@/lib/api";

const iconFor: Record<FileKind, any> = {
  image: FileImage,
  video: FileVideo,
  audio: FileAudio,
  pdf: FileText,
  document: FileText,
  spreadsheet: FileSpreadsheet,
  email: Mail,
  archive: FileArchive,
  log: ScrollText,
  text: FileText,
  other: FileIcon,
};

export function EvidenceGridInline({
  files,
  compact = false,
}: {
  files: EvidenceFile[];
  compact?: boolean;
}) {
  const [viewer, setViewer] = useState<EvidenceRow | null>(null);

  if (!files.length)
    return (
      <div className="glass-panel rounded-xl p-10 text-center text-sm text-muted-foreground">
        No evidence files match the current filters.
      </div>
    );
  return (
    <>
      <div
        className={cn(
          "grid gap-3",
          compact ? "md:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
        )}
      >
        {files.map((f) => {
          const Icon = iconFor[f.kind] ?? FileIcon;
          return (
            <div
              key={f.id}
              onClick={() => setViewer(f as unknown as EvidenceRow)}
              onDoubleClick={() => setViewer(f as unknown as EvidenceRow)}
              className="glass-panel group relative overflow-hidden rounded-xl transition hover:border-primary/60 hover:ring-1 hover:ring-primary/30 cursor-pointer"
              title={`Click to open: ${f.name}`}
            >
              {/* Thumbnail / icon area */}
              <div className="relative aspect-video overflow-hidden bg-surface-1">
                <div className="absolute inset-0 bg-grid opacity-40" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Icon className="h-10 w-10 text-primary/60" strokeWidth={1.5} />
                </div>

                {/* Kind badge */}
                <div className="absolute left-2 top-2 rounded border border-border bg-background/70 px-1.5 py-0.5 mono text-[10px] uppercase tracking-wider">
                  {f.kind}
                </div>

                {/* Open hint — visible on hover */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition bg-background/40">
                  <div className="flex items-center gap-1.5 rounded-md bg-primary/90 px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow">
                    <Eye className="h-3.5 w-3.5" />
                    Open
                  </div>
                </div>

                {/* Bookmark button — stops propagation */}
                <button
                  className="absolute right-2 top-2 rounded border border-border bg-background/70 p-1 text-muted-foreground hover:text-primary z-10"
                  onClick={(e) => e.stopPropagation()}
                  title="Bookmark"
                >
                  <Bookmark className="h-3 w-3" />
                </button>
              </div>

              {/* Card body */}
              <div className="p-3">
                <div className="mono truncate text-[11px] text-foreground">{f.name}</div>
                <div className="mono mt-1 truncate text-[10.5px] text-muted-foreground">{f.hash}</div>
                <div className="mt-2 flex items-center gap-1.5">
                  <EvidenceStatusBadge value={f.status} />
                  <ProcessingBadge value={f.processing} />
                </div>
                {f.processing !== "completed" && f.processing !== "uploaded" && (
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-3">
                    <div
                      className="h-full"
                      style={{
                        width: `${f.progress}%`,
                        background:
                          f.processing === "failed"
                            ? "oklch(0.62 0.22 25)"
                            : "var(--gradient-primary)",
                      }}
                    />
                  </div>
                )}
                <div className="mono mt-2 flex items-center justify-between text-[10.5px] text-muted-foreground">
                  <span>
                    {bytes(f.size)} · v{f.version}
                  </span>
                  <span>
                    <RelTime iso={f.uploadedAt} />
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full-screen media viewer dialog */}
      <MediaViewer
        open={!!viewer}
        onOpenChange={(v) => !v && setViewer(null)}
        evidence={viewer}
      />
    </>
  );
}
