import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Filter, Search, Upload, LayoutGrid, List as ListIcon } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EvidenceGridInline } from "@/features/evidence/evidence-grid-inline";
import { evidenceFiles } from "@/lib/mock-data";
import type { FileKind } from "@/lib/types";

export const Route = createFileRoute("/evidence")({
  head: () => ({ meta: [{ title: "Evidence Library · EVIDENCE OS" }] }),
  component: EvidencePage,
});

const KINDS: (FileKind | "all")[] = ["all","image","video","audio","pdf","document","spreadsheet","email","archive","log"];

function EvidencePage() {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<FileKind | "all">("all");

  const filtered = evidenceFiles.filter((f) =>
    (kind === "all" || f.kind === kind) &&
    (q === "" || f.name.toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <div>
      <PageHeader
        eyebrow="Global Library"
        title="Evidence"
        description="All files, media, documents, and logs ingested across investigations — searchable, versioned, and hashed."
        actions={<Button size="sm"><Upload className="mr-1.5 h-4 w-4" /> Upload files</Button>}
      />
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search files, hashes, tags…" className="h-8 w-80 pl-8" />
        </div>
        <span className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground"><Filter className="mr-1 inline h-3 w-3" />Kind</span>
        <div className="flex items-center gap-1 rounded-md border border-border bg-surface-1 p-0.5">
          {KINDS.map((k) => (
            <button key={k} onClick={() => setKind(k)} className={`rounded px-2 py-1 text-[11px] capitalize transition ${kind === k ? "bg-surface-3 text-foreground" : "text-muted-foreground hover:text-foreground"}`}>{k}</button>
          ))}
        </div>
        <span className="ml-auto mono text-[11px] text-muted-foreground">{filtered.length} files</span>
      </div>
      <div className="p-6">
        <EvidenceGridInline files={filtered} />
      </div>
    </div>
  );
}
