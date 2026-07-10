import { useMemo, useState } from "react";
import type { TimelineEvent } from "@/lib/types";
import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/format";
import { Calendar, ChevronsLeftRight, Filter } from "lucide-react";

const kindColors: Record<TimelineEvent["kind"], string> = {
  evidence: "oklch(0.78 0.14 210)",
  location: "oklch(0.72 0.16 155)",
  person: "oklch(0.72 0.18 295)",
  communication: "oklch(0.78 0.16 75)",
  system: "oklch(0.68 0.02 260)",
  note: "oklch(0.65 0.22 15)",
};

export function TimelineTrack({
  events,
  compact = false,
}: {
  events: TimelineEvent[];
  compact?: boolean;
}) {
  const [hover, setHover] = useState<TimelineEvent | null>(null);
  const [kindFilter, setKindFilter] = useState<Record<string, boolean>>({});

  const filtered = events.filter((e) => !kindFilter[e.kind]);
  const sorted = useMemo(
    () => [...filtered].sort((a, b) => +new Date(a.ts) - +new Date(b.ts)),
    [filtered],
  );
  const min = sorted.length ? +new Date(sorted[0].ts) : 0;
  const max = sorted.length ? +new Date(sorted[sorted.length - 1].ts) : 1;
  const span = Math.max(1, max - min);

  if (!events.length)
    return (
      <div className="glass-panel rounded-xl p-10 text-center text-sm text-muted-foreground">
        No timeline events yet.
      </div>
    );

  return (
    <div>
      {!compact && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="mono flex items-center gap-1 text-[10.5px] uppercase tracking-wider text-muted-foreground">
            <Filter className="h-3 w-3" /> Filter kinds:
          </span>
          {(Object.keys(kindColors) as (keyof typeof kindColors)[]).map((k) => (
            <button
              key={k}
              onClick={() => setKindFilter((s) => ({ ...s, [k]: !s[k] }))}
              className={cn(
                "mono flex items-center gap-1.5 rounded-md border border-border bg-surface-1 px-2 py-1 text-[11px] uppercase tracking-wider transition",
                kindFilter[k] && "opacity-40",
              )}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: kindColors[k] }} />
              {k}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-1 mono text-[11px] text-muted-foreground">
            <Calendar className="h-3 w-3" /> {shortDate(new Date(min).toISOString())} →{" "}
            {shortDate(new Date(max).toISOString())}
          </div>
        </div>
      )}

      <div className="glass-panel relative rounded-xl p-6">
        {/* Track */}
        <div className="relative h-2 rounded-full bg-surface-3">
          <div
            className="absolute inset-y-0 left-0 rounded-full"
            style={{
              width: "100%",
              background:
                "linear-gradient(90deg, oklch(0.78 0.14 210 / 0.3), oklch(0.62 0.18 295 / 0.3))",
            }}
          />
        </div>
        {/* Markers */}
        <div className="relative mt-4 h-24">
          {sorted.map((e, i) => {
            const left = ((+new Date(e.ts) - min) / span) * 100;
            const up = i % 2 === 0;
            return (
              <button
                key={e.id}
                onMouseEnter={() => setHover(e)}
                onMouseLeave={() => setHover(null)}
                className="absolute -translate-x-1/2 group"
                style={{ left: `${left}%`, top: up ? 0 : 48 }}
              >
                <div
                  className="absolute left-1/2 top-1/2 h-8 w-px -translate-x-1/2 bg-border"
                  style={{ transform: `translate(-50%, ${up ? "8px" : "-100%"})` }}
                />
                <div
                  className="relative h-3.5 w-3.5 rounded-full ring-2 ring-background"
                  style={{
                    background: kindColors[e.kind],
                    boxShadow: `0 0 12px ${kindColors[e.kind]}`,
                  }}
                />
              </button>
            );
          })}
        </div>
        {hover && (
          <div className="mono absolute left-1/2 top-2 -translate-x-1/2 rounded-md border border-border bg-surface-2/95 px-3 py-2 text-[11px] shadow-lg backdrop-blur">
            <div className="uppercase tracking-wider text-muted-foreground">
              {shortDate(hover.ts)}
            </div>
            <div className="mt-0.5 text-foreground">{hover.title}</div>
          </div>
        )}
      </div>

      {!compact && (
        <div className="mt-4 space-y-2">
          {sorted.slice(0, 20).map((e) => (
            <div key={e.id} className="glass-subtle flex items-start gap-3 rounded-md p-3">
              <span
                className="mt-1 h-2 w-2 shrink-0 rounded-full"
                style={{ background: kindColors[e.kind] }}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                    {shortDate(e.ts)} · {new Date(e.ts).toLocaleTimeString()}
                  </span>
                  <span className="mono text-[10.5px] uppercase tracking-wider text-primary">
                    {e.kind}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-sm font-medium">{e.title}</div>
                {e.description && (
                  <div className="mt-0.5 truncate text-xs text-muted-foreground">
                    {e.description}
                  </div>
                )}
              </div>
              <div className="mono shrink-0 text-[10.5px] text-muted-foreground">
                {e.confidence ?? "—"}%
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
