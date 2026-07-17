import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import {
  Bell,
  CheckCheck,
  FileText,
  MessageSquare,
  Upload,
  User,
  Cpu,
  RefreshCcw,
  Loader2,
  Filter,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listNotifications, markNotificationRead, markAllNotificationsRead } from "@/lib/api";
import { RelTime } from "@/components/shared/rel-time";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";

const iconFor: Record<string, any> = {
  processing: Cpu,
  upload: Upload,
  comment: MessageSquare,
  report: FileText,
  mention: User,
  update: Bell,
};

const FILTERS = ["all", "unread", "processing", "report", "mention", "upload", "update"] as const;
type FilterKey = (typeof FILTERS)[number];

export const Route = createFileRoute("/notifications")({
  head: () => ({ meta: [{ title: "Notifications · EVIDENCE OS" }] }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const qc = useQueryClient();
  const { isAuthenticated } = useAuth();
  const [filter, setFilter] = useState<FilterKey>("all");

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: listNotifications,
    enabled: isAuthenticated,
    refetchInterval: 30_000,
  });

  const markOneMut = useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const markAllMut = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      toast.success("All notifications marked as read");
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });

  const unread = notifications.filter((n) => !n.read).length;

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === "all") return true;
      if (filter === "unread") return !n.read;
      return n.kind === filter;
    });
  }, [notifications, filter]);

  return (
    <div>
      <PageHeader
        eyebrow="Signals"
        title="Notifications"
        description="Real-time alerts across the platform — mentions, uploads, processing completions, and case updates."
        actions={
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => qc.invalidateQueries({ queryKey: ["notifications"] })}
            >
              <RefreshCcw className="mr-1.5 h-3.5 w-3.5" /> Refresh
            </Button>
            {unread > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => markAllMut.mutate()}
                disabled={markAllMut.isPending}
              >
                <CheckCheck className="mr-1.5 h-4 w-4" />
                Mark all read ({unread})
              </Button>
            )}
          </div>
        }
      />

      {/* Filter chips */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
        <span className="mono flex items-center gap-1 text-[10.5px] uppercase tracking-wider text-muted-foreground">
          <Filter className="h-3 w-3" /> Filter
        </span>
        <div className="flex flex-wrap gap-1 rounded-md border border-border bg-surface-1 p-0.5">
          {FILTERS.map((f) => {
            const count =
              f === "all"
                ? notifications.length
                : f === "unread"
                ? unread
                : notifications.filter((n) => n.kind === f).length;
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] capitalize transition ${filter === f ? "bg-surface-3 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {f}
                {count > 0 && (
                  <span className="mono rounded-full bg-surface-2 px-1 text-[9px]">{count}</span>
                )}
              </button>
            );
          })}
        </div>
        <span className="ml-auto mono text-[11px] text-muted-foreground">
          {filtered.length} of {notifications.length}
        </span>
      </div>

      <div className="p-6">
        {isLoading && (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading notifications…
          </div>
        )}

        {!isLoading && filtered.length === 0 && (
          <GlassCard className="p-12 text-center">
            <Bell className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
            <h3 className="text-base font-semibold">
              {filter === "unread" ? "All caught up" : "No notifications"}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {filter === "all"
                ? "Notifications appear here when evidence finishes processing, reports are ready, or team members mention you."
                : `No ${filter} notifications found.`}
            </p>
          </GlassCard>
        )}

        {!isLoading && filtered.length > 0 && (
          <GlassCard className="divide-y divide-border overflow-hidden">
            {filtered.map((n) => {
              const Icon = iconFor[n.kind] ?? Bell;
              return (
                <div
                  key={n.id}
                  className={`flex items-start gap-4 p-4 cursor-pointer transition hover:bg-surface-1/50 ${!n.read ? "bg-primary/5 border-l-2 border-l-primary" : ""}`}
                  onClick={() => {
                    if (!n.read) markOneMut.mutate(n.id);
                  }}
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border ${!n.read ? "border-primary/40 bg-primary/10" : "border-border bg-surface-1"}`}
                  >
                    <Icon
                      className={`h-4 w-4 ${!n.read ? "text-primary" : "text-muted-foreground"}`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{n.title}</span>
                      {!n.read && (
                        <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_oklch(0.70_0.2_250/0.8)]" />
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>
                    <div className="mono mt-1 flex items-center gap-3 text-[10.5px] uppercase tracking-wider text-muted-foreground">
                      <RelTime iso={n.created_at} /> · {n.kind}
                      {n.case_id && (
                        <Link
                          to="/cases/$caseId"
                          params={{ caseId: n.case_id }}
                          onClick={(e) => e.stopPropagation()}
                          className="text-primary hover:underline"
                        >
                          Open case →
                        </Link>
                      )}
                    </div>
                  </div>
                  {n.read && (
                    <div className="mono text-[10px] text-muted-foreground shrink-0">read</div>
                  )}
                </div>
              );
            })}
          </GlassCard>
        )}
      </div>
    </div>
  );
}
