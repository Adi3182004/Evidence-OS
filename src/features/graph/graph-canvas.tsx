import { useMemo, useRef, useState } from "react";
import type { GraphNode, GraphEdge } from "@/lib/types";

const kindColor: Record<GraphNode["kind"], string> = {
  person: "oklch(0.72 0.18 295)",
  org: "oklch(0.78 0.14 210)",
  vehicle: "oklch(0.78 0.16 75)",
  phone: "oklch(0.75 0.17 155)",
  email: "oklch(0.75 0.17 155)",
  location: "oklch(0.72 0.16 155)",
  event: "oklch(0.65 0.22 15)",
  document: "oklch(0.68 0.02 260)",
  case: "oklch(0.78 0.14 210)",
};

function layout(nodes: GraphNode[], edges: GraphEdge[]) {
  const n = Math.max(1, nodes.length);
  const pos = new Map<string, { x: number; y: number }>();
  nodes.forEach((node, i) => {
    const angle = (i / n) * Math.PI * 2;
    const r = 250 + ((i * 37) % 90);
    pos.set(node.id, { x: 400 + Math.cos(angle) * r, y: 300 + Math.sin(angle) * r });
  });
  for (let iter = 0; iter < 60; iter++) {
    for (const e of edges) {
      const a = pos.get(e.source),
        b = pos.get(e.target);
      if (!a || !b) continue;
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const f = (d - 180) * 0.02;
      const ux = dx / d,
        uy = dy / d;
      a.x += ux * f;
      a.y += uy * f;
      b.x -= ux * f;
      b.y -= uy * f;
    }
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = pos.get(nodes[i].id)!,
          b = pos.get(nodes[j].id)!;
        const dx = b.x - a.x,
          dy = b.y - a.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d < 130) {
          const f = (130 - d) * 0.05;
          const ux = dx / d,
            uy = dy / d;
          a.x -= ux * f;
          a.y -= uy * f;
          b.x += ux * f;
          b.y += uy * f;
        }
      }
    }
  }
  return pos;
}

export function GraphCanvas({
  nodes: nodesProp,
  edges: edgesProp,
}: { nodes?: GraphNode[]; edges?: GraphEdge[] } = {}) {
  const nodes = nodesProp ?? [];
  const edges = edgesProp ?? [];
  const positions = useMemo(() => layout(nodes, edges), [nodes, edges]);
  const [selected, setSelected] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number } | null>(null);

  const selectedNode = nodes.find((n) => n.id === selected);
  const selectedEdges = edges.filter((e) => e.source === selected || e.target === selected);

  return (
    <div className="grid h-full gap-3 lg:grid-cols-[1fr_320px]">
      <div className="glass-panel relative overflow-hidden rounded-xl bg-grid">
        <div className="absolute left-3 top-3 z-10 flex gap-1 rounded-md border border-border bg-surface-1/80 p-1 backdrop-blur">
          <button
            className="mono rounded px-2 py-1 text-[11px] hover:bg-surface-2"
            onClick={() => setZoom((z) => Math.min(2, z + 0.15))}
          >
            +
          </button>
          <button
            className="mono rounded px-2 py-1 text-[11px] hover:bg-surface-2"
            onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))}
          >
            −
          </button>
          <button
            className="mono rounded px-2 py-1 text-[11px] hover:bg-surface-2"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
          >
            fit
          </button>
        </div>
        <svg
          viewBox="0 0 800 600"
          className="h-full w-full cursor-grab active:cursor-grabbing"
          onMouseDown={(e) => {
            dragRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
          }}
          onMouseMove={(e) => {
            if (dragRef.current)
              setPan({ x: e.clientX - dragRef.current.x, y: e.clientY - dragRef.current.y });
          }}
          onMouseUp={() => {
            dragRef.current = null;
          }}
          onMouseLeave={() => {
            dragRef.current = null;
          }}
        >
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {edges.map((e) => {
              const a = positions.get(e.source),
                b = positions.get(e.target);
              if (!a || !b) return null;
              const highlight = selected && (e.source === selected || e.target === selected);
              return (
                <g key={e.id}>
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={highlight ? "oklch(0.78 0.14 210)" : "oklch(1 0 0 / 0.12)"}
                    strokeWidth={highlight ? 1.5 : 1}
                  />
                  <text
                    x={(a.x + b.x) / 2}
                    y={(a.y + b.y) / 2}
                    fontSize={9}
                    fill="oklch(0.68 0.02 260)"
                    textAnchor="middle"
                    className="mono select-none pointer-events-none"
                  >
                    {e.label}
                  </text>
                </g>
              );
            })}
            {nodes.map((n) => {
              const p = positions.get(n.id);
              if (!p) return null;
              const isSel = selected === n.id;
              const r = n.risk ? 10 + (n.risk / 100) * 10 : 12;
              return (
                <g key={n.id} onClick={() => setSelected(n.id)} className="cursor-pointer">
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={r + 6}
                    fill={kindColor[n.kind]}
                    opacity={isSel ? 0.25 : 0}
                  />
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={r}
                    fill={kindColor[n.kind]}
                    stroke="oklch(0.16 0.02 260)"
                    strokeWidth={2}
                  />
                  <text
                    x={p.x}
                    y={p.y + r + 12}
                    fontSize={11}
                    fill="oklch(0.9 0.005 250)"
                    textAnchor="middle"
                    className="select-none pointer-events-none"
                  >
                    {n.label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
        <div className="mono absolute bottom-3 left-3 flex flex-wrap gap-3 rounded-md border border-border bg-surface-1/80 px-3 py-2 text-[10.5px] backdrop-blur">
          {(Object.keys(kindColor) as (keyof typeof kindColor)[]).map((k) => (
            <span
              key={k}
              className="flex items-center gap-1 uppercase tracking-wider text-muted-foreground"
            >
              <span className="h-2 w-2 rounded-full" style={{ background: kindColor[k] }} /> {k}
            </span>
          ))}
        </div>
      </div>

      <div className="glass-panel rounded-xl p-4">
        <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
          Node inspector
        </div>
        {selectedNode ? (
          <div className="mt-3">
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full"
                style={{ background: kindColor[selectedNode.kind] }}
              />
              <span className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                {selectedNode.kind}
              </span>
            </div>
            <div className="mt-1 text-base font-semibold">{selectedNode.label}</div>
            {selectedNode.risk !== undefined && (
              <div className="mono mt-2 text-[11px]">
                <span className="text-muted-foreground">risk score:</span>{" "}
                <span className="text-warning">{selectedNode.risk}</span>
              </div>
            )}
            <div className="mono mt-4 text-[10.5px] uppercase tracking-wider text-muted-foreground">
              Connections
            </div>
            <div className="mt-2 space-y-1.5">
              {selectedEdges.map((e) => {
                const other = nodes.find(
                  (n) => n.id === (e.source === selected ? e.target : e.source),
                );
                if (!other) return null;
                return (
                  <div
                    key={e.id}
                    className="rounded border border-border bg-surface-1/60 p-2 text-xs"
                  >
                    <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                      {e.label}
                    </div>
                    <div className="mt-0.5">{other.label}</div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            Click a node to inspect its details, relationships, and risk score.
          </p>
        )}
      </div>
    </div>
  );
}
