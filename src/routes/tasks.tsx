import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { Loader2, Plus, Trash2, CheckSquare, AlertCircle, Calendar } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { listTasks, createTask, updateTaskStatus, deleteTask, type TaskRow } from "@/lib/api";
import { PriorityBadge } from "@/components/shared/badges";
import { RelTime } from "@/components/shared/rel-time";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/tasks")({
  head: () => ({ meta: [{ title: "Tasks · EVIDENCE OS" }] }),
  component: TasksPage,
});

type Priority = TaskRow["priority"];
type Status = TaskRow["status"];
const COLS: Status[] = ["todo", "in-progress", "review", "done"];
const COL_LABELS: Record<Status, string> = {
  todo: "To Do",
  "in-progress": "In Progress",
  review: "Review",
  done: "Done",
};

function TasksPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [caseFilter, setCaseFilter] = useState<string>("all");

  const {
    data: tasks = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["global-tasks", caseFilter],
    queryFn: () => listTasks(caseFilter === "all" ? undefined : caseFilter),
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

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: Status }) => updateTaskStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["global-tasks"] }),
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteTask(id),
    onSuccess: () => {
      toast.success("Task deleted");
      qc.invalidateQueries({ queryKey: ["global-tasks"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Workflow"
        title="Tasks"
        description="Assignments, checklists, and reviews across every open investigation."
        actions={<NewTaskDialog cases={cases} currentUserId={user?.id} />}
      />

      {/* Filter */}
      <div className="flex items-center gap-2 border-b border-border px-6 py-3">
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
          {isLoading ? "loading…" : `${tasks.length} tasks`}
        </span>
      </div>

      <div className="p-6">
        {isLoading && (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading tasks…
          </div>
        )}
        {error && (
          <GlassCard className="p-6 text-center">
            <AlertCircle className="mx-auto h-5 w-5 text-destructive mb-2" />
            <p className="text-sm text-destructive">{(error as Error).message}</p>
          </GlassCard>
        )}
        {!isLoading && !error && (
          <div className="grid gap-3 md:grid-cols-4">
            {COLS.map((col) => {
              const colTasks = tasks.filter((t) => t.status === col);
              return (
                <GlassCard key={col} className="p-3">
                  <div className="mono flex items-center justify-between text-[10.5px] uppercase tracking-wider text-muted-foreground mb-3">
                    <span>{COL_LABELS[col]}</span>
                    <span className="rounded-full border border-border bg-surface-2 px-1.5 py-0.5">
                      {colTasks.length}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {colTasks.length === 0 && (
                      <div className="rounded-md border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
                        No tasks
                      </div>
                    )}
                    {colTasks.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-md border border-border bg-surface-1/70 p-3 group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <PriorityBadge value={t.priority} />
                          </div>
                          <button
                            onClick={() => deleteMut.mutate(t.id)}
                            className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="mt-2 text-sm font-medium">{t.title}</div>
                        {t.description && (
                          <div className="mt-1 text-xs text-muted-foreground line-clamp-2">
                            {t.description}
                          </div>
                        )}
                        <div className="mt-2 flex items-center justify-between gap-2">
                          {t.due_date && (
                            <span className="mono flex items-center gap-1 text-[10px] text-muted-foreground">
                              <Calendar className="h-2.5 w-2.5" />
                              <RelTime iso={t.due_date} />
                            </span>
                          )}
                        </div>
                        {/* Status move buttons */}
                        <div className="mt-2 flex gap-1 flex-wrap">
                          {COLS.filter((c) => c !== col).map((next) => (
                            <button
                              key={next}
                              onClick={() => statusMut.mutate({ id: t.id, status: next })}
                              className="mono rounded border border-border bg-surface-2 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-muted-foreground hover:text-foreground transition"
                            >
                              → {COL_LABELS[next]}
                            </button>
                          ))}
                        </div>
                        {t.case_id && (
                          <Link
                            to="/cases/$caseId"
                            params={{ caseId: t.case_id }}
                            className="mt-1.5 block mono text-[9px] uppercase tracking-wider text-primary hover:underline truncate"
                          >
                            {cases.find((c: any) => c.id === t.case_id)?.code ??
                              t.case_id.slice(0, 8)}
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function NewTaskDialog({ cases, currentUserId }: { cases: any[]; currentUserId?: string }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    case_id: "",
    title: "",
    description: "",
    priority: "medium" as Priority,
    due_date: "",
  });

  const mut = useMutation({
    mutationFn: () =>
      createTask({
        case_id: form.case_id,
        title: form.title,
        description: form.description || undefined,
        priority: form.priority,
        assignee_id: currentUserId ?? null,
        due_date: form.due_date || null,
      }),
    onSuccess: () => {
      toast.success("Task created");
      qc.invalidateQueries({ queryKey: ["global-tasks"] });
      setOpen(false);
      setForm({ case_id: "", title: "", description: "", priority: "medium", due_date: "" });
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed to create task"),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-1.5 h-4 w-4" /> New task
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create task</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mut.mutate();
          }}
          className="space-y-3"
        >
          <div>
            <div className="mono mb-1 text-[10.5px] uppercase tracking-wider text-muted-foreground">
              Case
            </div>
            <Select value={form.case_id} onValueChange={(v) => setForm({ ...form, case_id: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Select case…" />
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
              Title
            </div>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div>
            <div className="mono mb-1 text-[10.5px] uppercase tracking-wider text-muted-foreground">
              Description
            </div>
            <Textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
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
            <div>
              <div className="mono mb-1 text-[10.5px] uppercase tracking-wider text-muted-foreground">
                Due date
              </div>
              <Input
                type="date"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!form.case_id || !form.title || mut.isPending}>
              {mut.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating…
                </>
              ) : (
                "Create task"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
