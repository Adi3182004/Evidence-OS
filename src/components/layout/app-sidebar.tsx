import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  FolderKanban,
  FileSearch,
  Waypoints,
  Clock,
  Search,
  FileText,
  CheckSquare,
  Bell,
  Settings,
  Shield,
  Activity,
  Boxes,
  HardDrive,
  Bot,
  Map,
  MessageSquare,
  Eye,
  Sparkles,
  Radio,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Avatar } from "@/components/shared/avatar";

import { useQuery } from "@tanstack/react-query";
import { listNotifications, getMyProfile } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";

const workspace = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Cases", url: "/cases", icon: FolderKanban },
  { title: "Evidence Library", url: "/evidence", icon: FileSearch },
  { title: "Global Timeline", url: "/timeline", icon: Clock },
  { title: "Knowledge Graph", url: "/graph", icon: Waypoints },
  { title: "Search", url: "/search", icon: Search },
];

const intelligence = [
  { title: "AI Investigator", url: "/assistant", icon: Bot },
  { title: "SilentEye", url: "/silenteye", icon: Eye },
  { title: "Communication", url: "/communication", icon: Radio },
  { title: "Geospatial", url: "/geospatial", icon: Map },
];

const work = [
  { title: "Tasks", url: "/tasks", icon: CheckSquare },
  { title: "Reports", url: "/reports", icon: FileText },
  { title: "Notifications", url: "/notifications", icon: Bell },
];

const system = [
  { title: "Processing Queue", url: "/queue", icon: Boxes },
  { title: "Audit Log", url: "/audit", icon: Activity },
  { title: "Storage", url: "/storage", icon: HardDrive },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const currentPath = useRouterState({ select: (r) => r.location.pathname });
  const isActive = (u: string) => currentPath === u || currentPath.startsWith(u + "/");
  const { isAuthenticated } = useAuth();

  const { data: profile } = useQuery({
    queryKey: ["me"],
    queryFn: getMyProfile,
    enabled: isAuthenticated,
  });

  const { data: notifs = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: listNotifications,
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
  const unread = notifs.filter((n) => !n.read).length;

  const { user } = useAuth();

  const initials =
    profile?.initials ??
    profile?.display_name?.slice(0, 2).toUpperCase() ??
    user?.email?.slice(0, 2).toUpperCase() ??
    "US";
  const color = profile?.avatar_color ?? "hsl(var(--primary))";
  const displayName = profile?.display_name ?? user?.email?.split("@")[0] ?? "User Session";
  const role = (profile as any)?.role ?? "Analyst";

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div
            className="relative flex h-8 w-8 items-center justify-center rounded-md shrink-0"
            style={{ background: "var(--gradient-primary)", boxShadow: "var(--glow-primary)" }}
          >
            <Shield className="h-4 w-4 text-background" strokeWidth={2.5} />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight leading-tight">EVIDENCE OS</div>
              <div className="mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Intelligence Platform
              </div>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="scrollbar-thin">
        {[
          { label: "Workspace", items: workspace },
          { label: "Intelligence", items: intelligence },
          { label: "Work", items: work },
          { label: "System", items: system },
        ].map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="mono text-[10px] uppercase tracking-[0.18em]">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={isActive(item.url)} tooltip={item.title}>
                      <Link to={item.url} className="flex items-center gap-2 relative">
                        <item.icon className="h-4 w-4" />
                        {!collapsed && <span>{item.title}</span>}
                        {/* Notification badge */}
                        {item.url === "/notifications" && unread > 0 && (
                          <span className="ml-auto flex h-4 w-4 items-center justify-center rounded-full bg-critical text-[9px] font-bold text-white">
                            {unread > 9 ? "9+" : unread}
                          </span>
                        )}
                        {/* AI badge */}
                        {item.url === "/assistant" && !collapsed && (
                          <span className="ml-auto">
                            <Sparkles className="h-3 w-3 text-primary opacity-60" />
                          </span>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <Avatar initials={initials} color={color} size={32} />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{displayName}</div>
              <div className="mono truncate text-[10px] uppercase tracking-wider text-muted-foreground">
                {role}
              </div>
            </div>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
