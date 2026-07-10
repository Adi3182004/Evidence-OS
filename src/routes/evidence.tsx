import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Filter, Search, Upload, Loader2, AlertCircle } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EvidenceGridInline } from "@/features/evidence/evidence-grid-inline";
import { supabase } from "@/integrations/supabase/client";
import type { FileKind } from "@/lib/types";

export const Route = createFileRoute("/evidence")({
  head: () => ({ meta: [{ title: "Evidence Library · EVIDENCE OS" }] }),
  component: EvidencePage,
});

const KINDS: (FileKind | "all")[] = [
  "all",
  "image",
  "video",
  "audio",
  "pdf",
  "document",
  "spreadsheet",
  "email",
  "archive",
  "log",
];

function EvidencePage() {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<FileKind | "all">("all");

  const {
    data: evidenceFiles = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["global-evidence"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("evidence")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const filtered = evidenceFiles.filter(
    (f) =>
      (kind === "all" || f.kind === kind) &&
      (q === "" || f.name.toLowerCase().includes(q.toLowerCase())),
  );

  return (
    <div>
      <PageHeader
        eyebrow="Global Library"
        title="Evidence"
        description="All files, media, documents, and logs ingested across investigations — searchable, versioned, and hashed."
        actions={
          <Button size="sm">
            <Upload className="mr-1.5 h-4 w-4" /> Upload files
          </Button>
        }
      />
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search files, hashes, tags…"
            className="h-8 w-80 pl-8"
          />
        </div>
        <span className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
          <Filter className="mr-1 inline h-3 w-3" />
          Kind
        </span>
        <div className="flex items-center gap-1 rounded-md border border-border bg-surface-1 p-0.5">
          {KINDS.map((k) => (
            <button
              key={k}
              onClick={() => setKind(k)}
              className={`rounded px-2 py-1 text-[11px] capitalize transition ${kind === k ? "bg-surface-3 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {k}
            </button>
          ))}
        </div>
        <span className="ml-auto mono text-[11px] text-muted-foreground">
          {isLoading ? "loading…" : `${filtered.length} files`}
        </span>
      </div>
      <div className="p-6">
        {isLoading && (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading evidence library…
          </div>
        )}

        {error && (
          <GlassCard className="p-6 text-center">
            <AlertCircle className="mx-auto h-5 w-5 text-destructive mb-2" />
            <p className="text-sm text-destructive">
              Failed to load evidence library: {(error as Error).message}
            </p>
          </GlassCard>
        )}

        {!isLoading && !error && filtered.length === 0 && (
          <GlassCard className="p-12 text-center">
            <HardDrive className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
            <h3 className="text-base font-semibold">No evidence items</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {evidenceFiles.length === 0
                ? "Upload files inside case workspaces to populate your global evidence library."
                : "No files match your current filters."}
            </p>
          </GlassCard>
        )}

        {!isLoading && !error && filtered.length > 0 && (
          <EvidenceGridInline files={filtered as unknown as import("@/lib/types").EvidenceFile[]} />
        )}
      </div>
    </div>
  );
}

const HardDrive = ({ className }: { className?: string }) => (
  <svg
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect width="20" height="8" x="2" y="3" rx="2" />
    <rect width="20" height="8" x="2" y="13" rx="2" />
    <line x1="6" x2="6.01" y1="7" y2="7" />
    <line x1="6" x2="6.01" y1="17" y2="17" />
    <line x1="10" x2="10.01" y1="7" y2="7" />
    <line x1="10" x2="10.01" y1="17" y2="17" />
  </svg>
);
