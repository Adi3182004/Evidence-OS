import { RelTime } from "@/components/shared/rel-time";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Filter, LayoutGrid, List, Plus, Search, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CaseStatusBadge, PriorityBadge } from "@/components/shared/badges";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { listCases, createCase, type CaseRow } from "@/lib/api";
import { toast } from "sonner";

type Priority = CaseRow["priority"];
type CStatus = CaseRow["status"];

export const Route = createFileRoute("/cases/")({
  head: () => ({ meta: [{ title: "Cases · EVIDENCE OS" }] }),
  component: CasesPage,
});

function CasesPage() {
  const [view, setView] = useState<"grid" | "list">("list");
  const [q, setQ] = useState("");
  const [priority, setPriority] = useState<Priority | "all">("all");
  const [status, setStatus] = useState<CStatus | "all">("all");

  const { data: cases = [], isLoading } = useQuery({ queryKey: ["cases"], queryFn: listCases });

  const filtered = cases.filter(
    (c) =>
      (q === "" ||
        (c.title + c.code + (c.description ?? "")).toLowerCase().includes(q.toLowerCase())) &&
      (priority === "all" || c.priority === priority) &&
      (status === "all" || c.status === status),
  );

  return (
    <div>
      <PageHeader
        eyebrow="Investigations"
        title="Cases"
        description="All active, pending, and closed investigations across your organization."
        actions={<NewCaseDialog />}
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search cases…"
            className="h-8 w-72 pl-8"
          />
        </div>
        <FilterChips
          label="Priority"
          value={priority}
          onChange={(val) => setPriority(val as Priority | "all")}
          options={["all", "low", "medium", "high", "critical"]}
        />
        <FilterChips
          label="Status"
          value={status}
          onChange={(val) => setStatus(val as CStatus | "all")}
          options={["all", "open", "active", "pending", "closed", "archived"]}
        />
        <div className="ml-auto flex items-center gap-1 rounded-md border border-border bg-surface-1 p-0.5">
          <Button
            variant={view === "list" ? "secondary" : "ghost"}
            size="icon"
            className="h-7 w-7"
            onClick={() => setView("list")}
          >
            <List className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant={view === "grid" ? "secondary" : "ghost"}
            size="icon"
            className="h-7 w-7"
            onClick={() => setView("grid")}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="p-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <GlassCard className="p-12 text-center">
            <h3 className="text-base font-semibold">No investigations yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Create your first case to start uploading evidence, building timelines, and mapping
              relationships.
            </p>
            <div className="mt-4 inline-flex">
              <NewCaseDialog />
            </div>
          </GlassCard>
        ) : view === "list" ? (
          <GlassCard className="overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-surface-1/60">
                <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 text-left font-medium">Case</th>
                  <th className="px-4 py-3 text-left font-medium">Priority</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Risk</th>
                  <th className="px-4 py-3 text-right font-medium">Progress</th>
                  <th className="px-4 py-3 text-right font-medium">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((c) => (
                  <tr key={c.id} className="group cursor-pointer transition hover:bg-surface-1/80">
                    <td className="px-4 py-3">
                      <Link to="/cases/$caseId" params={{ caseId: c.id }} className="block">
                        <div className="mono text-[11px] text-muted-foreground">{c.code}</div>
                        <div className="mt-0.5 truncate font-medium">{c.title}</div>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge value={c.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <CaseStatusBadge value={c.status} />
                    </td>
                    <td className="mono px-4 py-3 text-right">
                      <RiskChip value={c.risk} />
                    </td>
                    <td className="mono px-4 py-3 text-right">{c.progress}%</td>
                    <td className="mono px-4 py-3 text-right text-xs text-muted-foreground">
                      <RelTime iso={c.updated_at ?? new Date().toISOString()} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((c) => (
              <CaseCard key={c.id} c={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function NewCaseDialog() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    code: "",
    title: "",
    description: "",
    priority: "medium" as Priority,
    location: "",
  });
  const qc = useQueryClient();
  const mut = useMutation({
    mutationFn: () => createCase(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cases"] });
      toast.success("Case created");
      setOpen(false);
      setForm({ code: "", title: "", description: "", priority: "medium", location: "" });
    },
    onError: (e: Error) => toast.error(e?.message ?? "Failed to create case"),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-1.5 h-4 w-4" /> New investigation
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New investigation</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mut.mutate();
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Case code"
              value={form.code}
              onChange={(v: string) => setForm({ ...form, code: v })}
              placeholder="EVO-2026-001"
              required
            />
            <div>
              <div className="mono mb-1 text-[10.5px] uppercase tracking-wider text-muted-foreground">
                Priority
              </div>
              <Select
                value={form.priority}
                onValueChange={(v) => setForm({ ...form, priority: v as Priority })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["low", "medium", "high", "critical"] as Priority[]).map((p) => (
                    <SelectItem key={p} value={p} className="capitalize">
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Field
            label="Title"
            value={form.title}
            onChange={(v: string) => setForm({ ...form, title: v })}
            required
          />
          <div>
            <div className="mono mb-1 text-[10.5px] uppercase tracking-wider text-muted-foreground">
              Description
            </div>
            <Textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <Field
            label="Location"
            value={form.location}
            onChange={(v: string) => setForm({ ...form, location: v })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mut.isPending}>
              {mut.isPending ? "Creating…" : "Create case"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface FieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  label: string;
  value: string;
  onChange: (val: string) => void;
}

function Field({ label, value, onChange, ...rest }: FieldProps) {
  return (
    <label className="block">
      <div className="mono mb-1 text-[10.5px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <Input value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
    </label>
  );
}

function FilterChips<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: T[];
}) {
  return (
    <div className="flex items-center gap-1">
      <span className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
        <Filter className="mr-1 inline h-3 w-3" />
        {label}
      </span>
      <div className="flex items-center gap-1 rounded-md border border-border bg-surface-1 p-0.5">
        {options.map((o) => (
          <button
            key={o}
            onClick={() => onChange(o)}
            className={`rounded px-2 py-1 text-[11px] capitalize transition ${value === o ? "bg-surface-3 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

function RiskChip({ value }: { value: number }) {
  const color =
    value >= 80
      ? "text-critical"
      : value >= 60
        ? "text-destructive"
        : value >= 40
          ? "text-warning"
          : "text-success";
  return <span className={color}>{value}</span>;
}

function CaseCard({ c }: { c: CaseRow }) {
  return (
    <Link
      to="/cases/$caseId"
      params={{ caseId: c.id }}
      className="glass-panel group block rounded-xl p-5 transition hover:-translate-y-0.5 hover:border-border-strong"
    >
      <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
        {c.code}
      </div>
      <h3 className="mt-1 truncate text-base font-semibold">{c.title}</h3>
      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{c.description}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <PriorityBadge value={c.priority} />
        <CaseStatusBadge value={c.status} />
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
        <div className="mono text-[10.5px] text-muted-foreground">
          Risk <RiskChip value={c.risk} /> · Progress {c.progress}%
        </div>
        <span className="mono text-[10.5px] text-muted-foreground">
          <RelTime iso={c.updated_at ?? new Date().toISOString()} />
        </span>
      </div>
    </Link>
  );
}
