import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function GlassCard({
  children,
  className,
  glow,
}: {
  children: ReactNode;
  className?: string;
  glow?: boolean;
}) {
  return (
    <div
      className={cn(
        "glass-panel rounded-xl relative overflow-hidden",
        glow &&
          "before:absolute before:inset-0 before:-z-10 before:bg-[radial-gradient(circle_at_top_right,oklch(0.78_0.14_210/0.15),transparent_60%)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  delta,
  icon,
}: {
  label: string;
  value: ReactNode;
  delta?: string;
  icon?: ReactNode;
}) {
  const positive = delta?.startsWith("+");
  return (
    <GlassCard className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
            {label}
          </div>
          <div className="mt-2 text-3xl font-semibold tracking-tight">{value}</div>
          {delta && (
            <div
              className={cn("mono mt-1 text-xs", positive ? "text-success" : "text-destructive")}
            >
              {delta}
            </div>
          )}
        </div>
        {icon && <div className="text-muted-foreground/80">{icon}</div>}
      </div>
    </GlassCard>
  );
}
