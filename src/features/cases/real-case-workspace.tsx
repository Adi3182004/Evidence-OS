import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { ArrowLeft, Upload, Loader2, FileText, Download, Share2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getCase, listEvidence, uploadEvidence, type EvidenceRow } from "@/lib/api";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { CaseStatusBadge, PriorityBadge } from "@/components/shared/badges";
import { RelTime } from "@/components/shared/rel-time";
import { bytes } from "@/lib/format";
import { toast } from "sonner";

export function RealCaseWorkspace({ caseId }: { caseId: string }) {
  const { data: c, isLoading } = useQuery({ queryKey: ["case", caseId], queryFn: () => getCase(caseId) });
  const { data: evidence = [] } = useQuery({ queryKey: ["evidence", caseId], queryFn: () => listEvidence(caseId), enabled: !!c });

  if (isLoading) {
    return <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  }
  if (!c) {
    return (
      <div className="p-10 text-center text-muted-foreground">
        <div>Case not found.</div>
        <Link to="/cases" className="mt-3 inline-block text-primary underline">Back to cases</Link>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2">
            <Link to="/cases" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3 w-3" /> Cases</Link>
            <span>/ {c.code}</span>
          </span>
        }
        title={c.title}
        description={c.description ?? undefined}
        actions={
          <>
            <div className="flex items-center gap-2"><PriorityBadge value={c.priority} /><CaseStatusBadge value={c.status} /></div>
            <Button size="sm" variant="outline"><Share2 className="mr-1.5 h-3.5 w-3.5" /> Share</Button>
            <Button size="sm"><Download className="mr-1.5 h-3.5 w-3.5" /> Export</Button>
          </>
        }
      />

      <div className="grid gap-4 p-6 lg:grid-cols-3">
        <GlassCard className="p-5 lg:col-span-2">
          <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Case brief</div>
          <p className="mt-2 text-sm leading-relaxed text-foreground/90">{c.description || "No description."}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Field label="Location" value={c.location ?? "—"} />
            <Field label="Risk" value={String(c.risk)} />
            <Field label="Progress" value={`${c.progress}%`} />
            <Field label="Updated" value={<RelTime iso={c.updated_at} />} />
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Stats</div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Stat label="Evidence" value={evidence.length} />
            <Stat label="Size" value={bytes(evidence.reduce((s, e) => s + Number(e.size ?? 0), 0))} />
          </div>
        </GlassCard>

        <div className="lg:col-span-3">
          <EvidencePanel caseId={c.id} evidence={evidence} />
        </div>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm">{value}</div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-lg font-semibold">{value}</div>
    </div>
  );
}

function EvidencePanel({ caseId, evidence }: { caseId: string; evidence: EvidenceRow[] }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const mut = useMutation({
    mutationFn: async (files: FileList) => {
      for (const f of Array.from(files)) await uploadEvidence(caseId, f);
    },
    onMutate: () => setUploading(true),
    onSettled: () => setUploading(false),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["evidence", caseId] });
      toast.success("Evidence uploaded");
    },
    onError: (e: any) => toast.error(e?.message ?? "Upload failed"),
  });

  return (
    <GlassCard className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Evidence</div>
          <div className="text-sm font-medium">{evidence.length} files</div>
        </div>
        <div>
          <input ref={input} type="file" multiple hidden onChange={(e) => e.target.files && mut.mutate(e.target.files)} />
          <Button size="sm" onClick={() => input.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Upload className="mr-1.5 h-3.5 w-3.5" />}
            Upload
          </Button>
        </div>
      </div>

      {evidence.length === 0 ? (
        <div className="p-10 text-center text-sm text-muted-foreground">No evidence yet. Upload files to attach them to this case.</div>
      ) : (
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-surface-1/60">
            <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-3 text-left font-medium">Name</th>
              <th className="px-4 py-3 text-left font-medium">Kind</th>
              <th className="px-4 py-3 text-right font-medium">Size</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Uploaded</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {evidence.map((e) => (
              <tr key={e.id} className="hover:bg-surface-1/60">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="truncate">{e.name}</span>
                  </div>
                </td>
                <td className="mono px-4 py-3 text-[11px] uppercase text-muted-foreground">{e.kind}</td>
                <td className="mono px-4 py-3 text-right">{bytes(Number(e.size ?? 0))}</td>
                <td className="mono px-4 py-3 text-[11px] uppercase text-muted-foreground">{e.processing}</td>
                <td className="mono px-4 py-3 text-right text-xs text-muted-foreground"><RelTime iso={e.created_at ?? new Date().toISOString()} /></td>
                <td className="px-4 py-3 text-right">
                  <DownloadBtn path={e.storage_path} name={e.name} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </GlassCard>
  );
}

function DownloadBtn({ path, name }: { path: string | null; name: string }) {
  if (!path) return null;
  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={async () => {
        const { data, error } = await supabase.storage.from("evidence").createSignedUrl(path, 60);
        if (error || !data) return toast.error("Could not generate link");
        const a = document.createElement("a");
        a.href = data.signedUrl;
        a.download = name;
        a.click();
      }}
    >
      <Download className="h-3.5 w-3.5" />
    </Button>
  );
}
