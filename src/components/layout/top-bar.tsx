import { Search, Bell, Command, Plus, HelpCircle } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import { notifications } from "@/lib/mock-data";

export function TopBar() {
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background/70 px-3 backdrop-blur-xl">
      <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
      <div className="mx-2 h-6 w-px bg-border" />
      <Link to="/search" className="group flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-surface-1/80 px-3 text-sm text-muted-foreground transition hover:border-border-strong hover:text-foreground max-w-xl">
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
          <Link to="/cases"><Plus className="h-4 w-4" /> New Case</Link>
        </Button>
        <Button variant="ghost" size="icon" asChild>
          <Link to="/notifications" aria-label="Notifications" className="relative">
            <Bell className="h-4 w-4" />
            {unread > 0 && (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-critical shadow-[0_0_8px_oklch(0.60_0.25_15/0.9)]" />
            )}
          </Link>
        </Button>
        <Button variant="ghost" size="icon"><HelpCircle className="h-4 w-4" /></Button>
      </div>
    </header>
  );
}
