import { Search, Bell, Command, Plus, HelpCircle, LogOut } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@tanstack/react-router";
import { restartTutorial } from "@/components/onboarding/tutorial-overlay";
import { useQuery } from "@tanstack/react-query";
import { listNotifications, getMyProfile } from "@/lib/api";
import { useAuth, signOut } from "@/hooks/use-auth";
import { Avatar } from "@/components/shared/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function TopBar() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const { data: notifs = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: listNotifications,
    enabled: isAuthenticated,
  });
  const { data: profile } = useQuery({
    queryKey: ["me"],
    queryFn: getMyProfile,
    enabled: isAuthenticated,
  });
  const unread = notifs.filter((n) => !n.read).length;

  const initials = profile?.initials ?? profile?.display_name?.slice(0, 2).toUpperCase() ?? "??";
  const color = profile?.avatar_color ?? "oklch(0.60 0.15 250)";

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background/70 px-3 backdrop-blur-xl">
      <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
      <div className="mx-2 h-6 w-px bg-border" />
      <Link
        to="/search"
        className="group flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-surface-1/80 px-3 text-sm text-muted-foreground transition hover:border-border-strong hover:text-foreground max-w-xl"
      >
        <Search className="h-4 w-4" />
        <span className="truncate">Search cases, evidence, people, vehicles, entities…</span>
        <span className="ml-auto flex items-center gap-1">
          <kbd className="mono rounded border border-border bg-surface-2 px-1.5 py-0.5 text-[10px]">
            <Command className="mr-1 inline h-2.5 w-2.5" />K
          </kbd>
        </span>
      </Link>
      <div className="ml-auto flex items-center gap-1">
        <Button variant="ghost" size="sm" className="gap-1.5" asChild>
          <Link to="/cases">
            <Plus className="h-4 w-4" /> New Case
          </Link>
        </Button>
        <Button variant="ghost" size="icon" asChild>
          <Link to="/notifications" aria-label="Notifications" className="relative">
            <Bell className="h-4 w-4" />
            {unread > 0 && (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-critical shadow-[0_0_8px_oklch(0.60_0.25_15/0.9)]" />
            )}
          </Link>
        </Button>
        <Button variant="ghost" size="icon" onClick={restartTutorial} aria-label="Help Tutorial Briefing">
          <HelpCircle className="h-4 w-4" />
        </Button>

        {isAuthenticated && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="ml-1 rounded-full outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                <Avatar initials={initials} color={color} size={28} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="text-sm font-medium">{profile?.display_name ?? "Account"}</div>
                <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  {profile?.email ?? ""}
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/settings">Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/notifications">Notifications</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={async () => {
                  await signOut();
                  router.navigate({ to: "/auth/login" });
                }}
              >
                <LogOut className="mr-2 h-3.5 w-3.5" /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  );
}
