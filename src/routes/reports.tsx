import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FileBarChart2,
  FileText,
  Clock,
  ShieldAlert,
  Activity,
  Waypoints,
  Layers,
  Loader2,
  Download,
  Plus,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { listReports, createReport, signedReportUrl } from "@/lib/api";
import { supabase } from "@/integrations/supabase/client";
import { generateReportPdf } from "@/lib/ai.functions";
import { useServerFn } from "@tanstack/react-start";
import { RelTime } from "@/components/shared/rel-time";
import { toast } from "sonner";

const templates = [
  {
    id: "executive",
    name: "Executive Summary",
    icon: FileText,
    desc: "Board-ready narrative with key findings, risks, and recommended actions.",
  },
  {
    id: "forensic",
    name: "Forensic Report",
    icon: Layers,
    desc: "Technical forensic narrative covering evidence chain, methods, and integrity notes.",
  },
  {
    id: "timeline",
    name: "Timeline Report",
    icon: Clock,
    desc: "Chronological reconstruction of all correlated events with cited evidence.",
  },
  {
    id: "risk",
    name: "Risk Report",
    icon: ShieldAlert,
    desc: "Risk scoring across entities, transactions, and behavioral patterns.",
  },
  {
    id: "handoff",
    name: "Handoff Summary",
    icon: Waypoints,
    desc: "External counsel handoff: what has been done, what remains, custody status.",
  },
] as const;

type TemplateId = (typeof templates)[number]["id"];

export const Route = createFileRoute("/reports")({
  head: () => ({ meta: [{ title: "Reports · EVIDENCE OS" }] }),
  component: ReportsPage,
});

function ReportsPage() {
  const qc = useQueryClient();
  const { data: reports = [], isLoading } = useQuery({
    queryKey: ["reports"],
    queryFn: () => listReports(),
    refetchInterval: 10_000,
  });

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

  async function handleDownload(storagePath: string | null, title: string) {
    if (!storagePath) {
      toast.error("No file available");
      return;
    }
    try {
      const url = await signedReportUrl(storagePath, 300);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title}.pdf`;
      a.click();
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to download");
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Reporting"
        title="Reports & briefs"
        description="AI-generated investigation reports — select a case, choose a template, and generate a comprehensive PDF brief."
        actions={<GenerateDialog cases={cases} />}
      />

      {/* Template cards */}
      <div className="grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-5">
        {templates.map((t) => (
          <GlassCard
            key={t.id}
            className="group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-border-strong cursor-pointer"
          >
            <div
              className="flex h-10 w-10 items-center justify-center rounded-md"
              style={{ background: "var(--gradient-primary)" }}
            >
              <t.icon className="h-4 w-4 text-background" />
            </div>
            <div className="mt-3 font-semibold">{t.name}</div>
            <p className="mt-1 flex-1 text-xs text-muted-foreground">{t.desc}</p>
            <GenerateDialog cases={cases} preselect={t.id}>
              <Button variant="outline" size="sm" className="mt-4 w-full">
                Generate
              </Button>
            </GenerateDialog>
          </GlassCard>
        ))}
      </div>

      {/* Report history */}
      <div className="px-6 pb-6">
        <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground mb-3">
          Report history
        </div>
        {isLoading && (
          <div className="flex items-center gap-2 py-4 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading reports…
          </div>
        )}
        {!isLoading && reports.length === 0 && (
          <GlassCard className="p-8 text-center">
            <FileBarChart2 className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
            <h3 className="text-base font-semibold">No reports yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Generate your first report using a template above.
            </p>
          </GlassCard>
        )}
        {reports.length > 0 && (
          <GlassCard className="overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-surface-1/60">
                <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 text-left font-medium">Report</th>
                  <th className="px-4 py-3 text-left font-medium">Template</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Pages</th>
                  <th className="px-4 py-3 text-right font-medium">Created</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {reports.map((r) => (
                  <tr key={r.id} className="hover:bg-surface-1/50 transition">
                    <td className="px-4 py-3">
                      <div className="font-medium">{r.title}</div>
                      {r.summary && (
                        <div className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                          {r.summary}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs capitalize">{r.template}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`mono rounded-md border px-2 py-0.5 text-[10.5px] uppercase tracking-wider ${
                          r.status === "ready"
                            ? "border-success/30 bg-success/15 text-success"
                            : r.status === "generating"
                              ? "border-primary/30 bg-primary/15 text-primary animate-pulse"
                              : "border-border bg-surface-2 text-muted-foreground"
                        }`}
                      >
                        {r.status === "generating" && (
                          <Loader2 className="inline h-2.5 w-2.5 mr-1 animate-spin" />
                        )}
                        {r.status}
                      </span>
                    </td>
                    <td className="mono px-4 py-3 text-right">{r.pages || "—"}</td>
                    <td className="mono px-4 py-3 text-right text-xs text-muted-foreground">
                      <RelTime iso={r.created_at} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {r.case_id && (
                          <Button size="sm" variant="ghost" className="h-7" asChild>
                            <Link to="/cases/$caseId" params={{ caseId: r.case_id }}>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        )}
                        {r.status === "ready" && (r as any).storage_path && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 gap-1"
                            onClick={() => handleDownload((r as any).storage_path, r.title)}
                          >
                            <Download className="h-3.5 w-3.5" /> PDF
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        )}
      </div>
    </div>
  );
}

function GenerateDialog({
  cases,
  preselect,
  children,
}: {
  cases: any[];
  preselect?: TemplateId;
  children?: React.ReactNode;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [caseId, setCaseId] = useState("");
  const [template, setTemplate] = useState<TemplateId>(preselect ?? "executive");
  const [title, setTitle] = useState("");
  const generateFn = useServerFn(generateReportPdf);

  const mut = useMutation({
    mutationFn: async () => {
      if (!caseId || !title) throw new Error("Case and title required");
      const result = await generateFn({ data: { caseId, template, title } });
      return result;
    },
    onSuccess: () => {
      toast.success("Report generated successfully");
      qc.invalidateQueries({ queryKey: ["reports"] });
      setOpen(false);
      setCaseId("");
      setTitle("");
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed to generate report"),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children ?? (
          <Button size="sm">
            <Plus className="mr-1.5 h-4 w-4" /> Generate report
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Generate report</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mut.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <div className="mono mb-1 text-[10.5px] uppercase tracking-wider text-muted-foreground">
              Case
            </div>
            <Select value={caseId} onValueChange={setCaseId}>
              <SelectTrigger>
                <SelectValue placeholder="Select investigation…" />
              </SelectTrigger>
              <SelectContent>
                {cases.map((c: any) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <div className="mono mb-1 text-[10.5px] uppercase tracking-wider text-muted-foreground">
              Template
            </div>
            <Select value={template} onValueChange={(v) => setTemplate(v as TemplateId)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {templates.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <div className="mono mb-1 text-[10.5px] uppercase tracking-wider text-muted-foreground">
              Report title
            </div>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`${templates.find((t) => t.id === template)?.name ?? "Report"} — ${new Date().toLocaleDateString()}`}
              required
            />
          </div>
          {mut.isPending && (
            <div className="rounded-md border border-primary/30 bg-primary/5 p-3 text-sm text-primary flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              AI is generating your report… This may take 20–40 seconds.
            </div>
          )}
          {mut.isError && (
            <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive flex items-center gap-2">
              <AlertCircle className="h-4 w-4" /> {(mut.error as any)?.message ?? "Failed"}
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={mut.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!caseId || !title || mut.isPending}>
              {mut.isPending ? "Generating…" : "Generate PDF"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
