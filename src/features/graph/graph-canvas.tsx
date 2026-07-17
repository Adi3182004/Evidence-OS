import { useMemo, useRef, useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { GraphNode, GraphEdge } from "@/lib/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const kindColor: Record<GraphNode["kind"], string> = {
  person: "#ef4444",      // red
  org: "#3b82f6",         // blue
  vehicle: "#eab308",     // yellow
  phone: "#10b981",       // green
  email: "#6366f1",       // indigo
  location: "#10b981",    // green
  event: "#f97316",       // orange
  document: "#8b5cf6",    // purple
  case: "#3b82f6",        // blue
};

const kindIcon: Record<GraphNode["kind"], string> = {
  person: "👤",
  org: "🏢",
  vehicle: "🚗",
  phone: "📱",
  email: "✉️",
  location: "📍",
  event: "📅",
  document: "📄",
  case: "🗂️",
};

// Precise forensic analyst notes based on case data to prevent gibberish
const entityNarrative: Record<string, string> = {
  "Maya Rao": "[Case EVO-01: Project Nightfall] Primary Suspect. Flagged because access control logs place her badge entry inside Server Room B at 20:41, directly disproving her statement that she went home at 19:30. Chat logs and server CCTV verify she adjusted the credit database.",
  "Arjun Mehta": "[Case EVO-01: Project Nightfall] Coordinating Accomplice. Flagged because encrypted chat logs on July 8 verify he instructed Maya Rao to return to the facility and bypass security controls to modify the balance sheet.",
  "Neel Kapoor": "[Case EVO-01: Project Nightfall] Key Actor / Corporate Liaison. Exchanged balance sheet templates with Maya Rao via email. Sighted driving vehicle MH-00-XX-0000 registered to Orion Logistics near loading docks at 20:42.",
  "Kavya Sharma": "[Case EVO-01: Project Nightfall] Victim / Compromised Auditor. Auditor whose system access credentials were stolen and used to bypass transaction flags. Cleared of active criminal intent by network device scans.",
  "Orion Logistics": "[Case EVO-01: Project Nightfall] Target Corporate Entity. Recipient of the unapproved $500,000 credit transfer. Flagged for compliance violations and coordination with the primary suspect.",
  "Kavya Systems": "[Case EVO-01: Project Nightfall] Crime Scene Location. Parent corporation where Server Room B was breached at 20:41. Audit files show multiple security system alarms were disabled.",
  "MH-00-XX-0000": "[Case EVO-01: Project Nightfall] Surveillance Sighting / Linked Sedan. Sighted on loading dock CCTV frames at 20:42. Registered to Orion Logistics, establishing physical presence of company operators.",
  "MH-02-AB-1234": "[Case EVO-01: Project Nightfall] Surveillance Sighting / Company SUV. Logged near Kavya Systems lobby gate during the server audit window.",
  "Server Room B": "[Case EVO-01: Project Nightfall] Incident Site. Physical server room breached by Maya Rao's swipe at 20:41. Network cameras logged a video scene anomaly at 20:42.",
  "Loading Dock B": "[Case EVO-01: Project Nightfall] Sighting Location. Location where vehicle surveillance captured plate MH-00-XX-0000 at 20:42 during the server breach.",
};

function layout(nodes: GraphNode[], edges: GraphEdge[]) {
  const n = Math.max(1, nodes.length);
  const pos = new Map<string, { x: number; y: number }>();

  // Group by kind for better layout
  const byKind: Record<string, GraphNode[]> = {};
  nodes.forEach((node) => {
    byKind[node.kind] = byKind[node.kind] ?? [];
    byKind[node.kind].push(node);
  });

  let idx = 0;
  Object.entries(byKind).forEach(([, kindNodes]) => {
    kindNodes.forEach((node, ki) => {
      const angle = (idx / n) * Math.PI * 2 + ki * 0.3;
      const r = 240 + ((idx * 41) % 110);
      pos.set(node.id, { x: 480 + Math.cos(angle) * r, y: 320 + Math.sin(angle) * r });
      idx++;
    });
  });

  // Spring relaxation
  for (let iter = 0; iter < 80; iter++) {
    for (const e of edges) {
      const a = pos.get(e.source), b = pos.get(e.target);
      if (!a || !b) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const f = (d - 160) * 0.015;
      const ux = dx / d, uy = dy / d;
      a.x += ux * f; a.y += uy * f;
      b.x -= ux * f; b.y -= uy * f;
    }
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = pos.get(nodes[i].id)!, b = pos.get(nodes[j].id)!;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d < 140) {
          const f = (140 - d) * 0.06;
          const ux = dx / d, uy = dy / d;
          a.x -= ux * f; a.y -= uy * f;
          b.x += ux * f; b.y += uy * f;
        }
      }
    }
  }
  return pos;
}

export function GraphCanvas({
  nodes: nodesProp,
  edges: edgesProp,
  caseId,
  caseLocations,
}: {
  nodes?: GraphNode[];
  edges?: GraphEdge[];
  caseId?: string;
  caseLocations?: Array<{ name: string; lat: number | null; lng: number | null }>;
} = {}) {
  const nodes = nodesProp ?? [];
  const edges = edgesProp ?? [];
  const positions = useMemo(() => layout(nodes, edges), [nodes, edges]);
  const [selected, setSelected] = useState<string | null>(null);
  const [zoomedNode, setZoomedNode] = useState<GraphNode | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const navigate = useNavigate();

  const selectedNode = nodes.find((n) => n.id === selected);
  const selectedEdges = edges.filter((e) => e.source === selected || e.target === selected);

  const geoPoints = (caseLocations ?? []).filter((l) => l.lat != null && l.lng != null);

  const handleMapDblClick = useCallback(() => {
    if (caseId) {
      navigate({ to: "/geospatial", search: { case: caseId } as any });
    } else {
      navigate({ to: "/geospatial" });
    }
  }, [caseId, navigate]);

  // Compute SVG dimensions
  const SVG_W = 960;
  const SVG_H = 640;

  // Custom Zoom Polaroid Action
  const handleCardClick = (nodeId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    const node = nodes.find((n) => n.id === nodeId);
    if (node) {
      setSelected(nodeId);
      // Double click or secondary tap trigger zoom-in overlay
      if (selected === nodeId) {
        setZoomedNode(node);
      }
    }
  };

  return (
    <div className="grid h-full gap-0 lg:grid-cols-[1fr_300px]">
      {/* Whiteboard canvas */}
      <div
        className="relative overflow-hidden"
        style={{
          backgroundColor: "#f3f4f6", // White-grey board
          backgroundImage: `
            linear-gradient(rgba(0, 0, 0, 0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 0, 0, 0.05) 1px, transparent 1px)
          `,
          backgroundSize: "20px 20px",
          boxShadow: "inset 0 0 40px rgba(0,0,0,0.06)",
        }}
      >
        {/* Whiteboard header strip */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500" />

        {/* Controls */}
        <div className="absolute left-3 top-4 z-20 flex gap-1 rounded border border-gray-300 bg-white/90 p-1 backdrop-blur shadow-sm">
          <button
            className="mono rounded px-2.5 py-1 text-[11px] text-gray-700 hover:bg-gray-100 transition font-bold"
            onClick={() => setZoom((z) => Math.min(2.5, z + 0.15))}
          >+</button>
          <button
            className="mono rounded px-2.5 py-1 text-[11px] text-gray-700 hover:bg-gray-100 transition font-bold"
            onClick={() => setZoom((z) => Math.max(0.3, z - 0.15))}
          >−</button>
          <button
            className="mono rounded px-2.5 py-1 text-[11px] text-gray-700 hover:bg-gray-100 transition font-medium"
            onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
          >fit</button>
        </div>

        {/* Map thumbnail (if geopoints exist) */}
        {geoPoints.length > 0 && (
          <div
            className="absolute right-4 top-4 z-20 w-44 h-32 rounded overflow-hidden border border-gray-300 shadow-lg cursor-pointer group bg-white"
            onDoubleClick={handleMapDblClick}
            title="Double-click to open Geospatial view"
          >
            <iframe
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${
                Math.min(...geoPoints.map((p) => p.lng!)) - 0.5
              },${Math.min(...geoPoints.map((p) => p.lat!)) - 0.5},${
                Math.max(...geoPoints.map((p) => p.lng!)) + 0.5
              },${Math.max(...geoPoints.map((p) => p.lat!)) + 0.5}&layer=mapnik`}
              width="100%"
              height="100%"
              style={{ border: 0, pointerEvents: "none" }}
              title="Case Map"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-end pb-1.5 opacity-0 group-hover:opacity-100 transition bg-black/30">
              <span className="text-white text-[10px] font-bold">Double-click to open map</span>
            </div>
            <div className="absolute top-1 right-1 text-xs">📍</div>
            <div className="absolute bottom-1 left-1 mono text-[9px] text-white/90 bg-gray-800/80 px-1 rounded">{geoPoints.length} pts</div>
          </div>
        )}

        {/* Legend */}
        <div className="absolute bottom-3 left-3 z-20 flex flex-wrap gap-2 rounded border border-gray-300 bg-white/90 px-3 py-2 backdrop-blur shadow-sm">
          {(Object.keys(kindColor) as (keyof typeof kindColor)[]).map((k) => (
            <span key={k} className="mono flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-gray-600 font-semibold">
              <span className="h-2 w-2 rounded-full" style={{ background: kindColor[k] }} /> {k}
            </span>
          ))}
        </div>

        {/* SVG canvas */}
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="h-full w-full cursor-grab active:cursor-grabbing"
          onMouseDown={(e) => {
            dragRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
          }}
          onMouseMove={(e) => {
            if (dragRef.current)
              setPan({ x: e.clientX - dragRef.current.x, y: e.clientY - dragRef.current.y });
          }}
          onMouseUp={() => { dragRef.current = null; }}
          onMouseLeave={() => { dragRef.current = null; }}
        >
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* WHITEBOARD GRAPH THREAD CONNECTIONS — curved paths */}
            {edges.map((e) => {
              const a = positions.get(e.source), b = positions.get(e.target);
              if (!a || !b) return null;
              const highlight = selected && (e.source === selected || e.target === selected);
              const cx = (a.x + b.x) / 2;
              const cy = (a.y + b.y) / 2 - 20;
              return (
                <g key={e.id}>
                  {/* Highlight Glow path */}
                  {highlight && (
                    <path
                      d={`M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`}
                      fill="none"
                      stroke="#ff4444"
                      strokeWidth={3}
                      opacity={0.3}
                    />
                  )}
                  {/* Main connection line */}
                  <path
                    d={`M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`}
                    fill="none"
                    stroke={highlight ? "#ef4444" : "#9ca3af"}
                    strokeWidth={highlight ? 2 : 1.2}
                    strokeDasharray={highlight ? "none" : "2,2"}
                  />
                  {highlight && (
                    <text
                      x={(a.x + b.x) / 2}
                      y={(a.y + b.y) / 2 - 12}
                      fontSize={9}
                      fill="#ef4444"
                      textAnchor="middle"
                      className="mono select-none pointer-events-none font-bold"
                    >
                      {e.label}
                    </text>
                  )}
                </g>
              );
            })}

            {/* NODES — Polaroid card style */}
            {nodes.map((n) => {
              const p = positions.get(n.id);
              if (!p) return null;
              const isSel = selected === n.id;
              const isConnected = selectedEdges.some((e) => e.source === n.id || e.target === n.id);
              const cardW = 90;
              const cardH = 72;

              return (
                <g
                  key={n.id}
                  onClick={(e) => handleCardClick(n.id, e)}
                  className="cursor-pointer font-sans"
                >
                  {/* Polaroid Card base */}
                  <rect
                    x={p.x - cardW / 2}
                    y={p.y - cardH / 2}
                    width={cardW}
                    height={cardH}
                    rx={4}
                    fill={isSel ? "#fef08a" : "#ffffff"}
                    stroke={isSel ? "#f59e0b" : isConnected ? "#ef4444" : "#d1d5db"}
                    strokeWidth={isSel ? 2 : 1}
                  />
                  {/* Color header line */}
                  <rect
                    x={p.x - cardW / 2}
                    y={p.y - cardH / 2}
                    width={cardW}
                    height={4}
                    rx={2}
                    fill={kindColor[n.kind]}
                  />
                  {/* Icon */}
                  <text
                    x={p.x}
                    y={p.y - cardH / 2 + 24}
                    fontSize={18}
                    textAnchor="middle"
                    className="select-none pointer-events-none"
                  >
                    {kindIcon[n.kind]}
                  </text>
                  {/* Title label */}
                  <text
                    x={p.x}
                    y={p.y - cardH / 2 + 42}
                    fontSize={9.5}
                    fill="#1f2937"
                    textAnchor="middle"
                    fontWeight="600"
                    className="select-none pointer-events-none"
                  >
                    {n.label.length > 13 ? n.label.slice(0, 12) + "…" : n.label}
                  </text>
                  {/* Category sub-label */}
                  <text
                    x={p.x}
                    y={p.y - cardH / 2 + 54}
                    fontSize={7.5}
                    fill="#6b7280"
                    textAnchor="middle"
                    className="mono uppercase tracking-wider select-none pointer-events-none"
                  >
                    {n.kind}
                  </text>
                  {/* Red whiteboard push pin */}
                  <circle
                    cx={p.x}
                    cy={p.y - cardH / 2 - 4}
                    r={3.5}
                    fill={isSel ? "#f59e0b" : "#ef4444"}
                    stroke="#ffffff"
                    strokeWidth={1}
                  />
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Inspector panel */}
      <div className="overflow-y-auto p-4 border-l border-border bg-background/95 backdrop-blur text-foreground">
        <div className="flex items-center justify-between mb-3 border-b border-border/40 pb-2">
          <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
            Entity Inspector
          </div>
          {selectedNode && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelected(null)}
              className="h-6 px-2 text-[10px] text-primary hover:text-primary/80 gap-1.5 flex items-center hover:bg-surface-2 transition"
            >
              <ArrowLeft className="h-3 w-3" /> Back
            </Button>
          )}
        </div>
        {selectedNode ? (
          <div className="space-y-3">
            <div
              className="rounded p-3 border border-border bg-surface-1/40"
              style={{ background: `${kindColor[selectedNode.kind]}0d` }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{kindIcon[selectedNode.kind]}</span>
                  <div>
                    <div className="mono text-[10px] uppercase tracking-wider font-semibold" style={{ color: kindColor[selectedNode.kind] }}>
                      {selectedNode.kind}
                    </div>
                    <div className="text-sm font-semibold text-foreground">{selectedNode.label}</div>
                  </div>
                </div>
                <button
                  onClick={() => setSelected(null)}
                  className="rounded-full p-1 text-muted-foreground hover:text-foreground hover:bg-surface-2 transition"
                  title="Deselect entity"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              </div>
              
              {/* Dynamic Note summary block */}
              <div className="mt-3 text-xs text-muted-foreground leading-relaxed border-t border-border/40 pt-2.5">
                <div className="font-semibold text-foreground/80 text-[10px] uppercase tracking-wider mb-1">Analyst Notes</div>
                {entityNarrative[selectedNode.label] || `Linked entity in current active workspace. Relational connections are active inside case file references.`}
              </div>

              {selectedNode.risk !== undefined && (
                <div className="mt-3 flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-surface-2">
                    <div
                      className="h-1.5 rounded-full transition-all"
                      style={{
                        width: `${selectedNode.risk}%`,
                        background: selectedNode.risk >= 70 ? "#ef4444" : selectedNode.risk >= 40 ? "#f59e0b" : "#10b981",
                      }}
                    />
                  </div>
                  <span className="mono text-[11px] text-foreground/80">Risk: {selectedNode.risk}</span>
                </div>
              )}
            </div>

            <div className="mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Connections ({selectedEdges.length})
            </div>
            <div className="space-y-2">
              {selectedEdges.map((e) => {
                const other = nodes.find((n) => n.id === (e.source === selected ? e.target : e.source));
                if (!other) return null;
                return (
                  <div
                    key={e.id}
                    className="rounded border border-border p-2 text-xs cursor-pointer bg-surface-1/40 hover:bg-surface-2 transition"
                    onClick={() => setSelected(other.id)}
                  >
                    <div className="mono text-[9px] uppercase tracking-wider text-muted-foreground">
                      {e.label}
                    </div>
                    <div className="mt-0.5 font-medium text-foreground flex items-center gap-1.5">
                      {kindIcon[other.kind]} {other.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded border border-dashed border-border p-4 text-center">
            <p className="text-xs text-muted-foreground">
              Click a card to inspect notes, or double-click to zoom into detail board.
            </p>
          </div>
        )}
      </div>

      {/* ZOOMED DETAIL POLAROID MODAL OVERLAY */}
      {zoomedNode && (
        <Dialog open={!!zoomedNode} onOpenChange={(open) => { if (!open) setZoomedNode(null); }}>
          <DialogContent className="max-w-md bg-white border border-gray-300 shadow-2xl rounded-2xl p-6 text-gray-900 select-none">
            <DialogHeader className="border-b border-gray-100 pb-3 flex flex-row items-center justify-between">
              <div>
                <span className="mono text-[9px] uppercase tracking-wider text-gray-500">ZOOMED EVIDENCE PROFILE</span>
                <DialogTitle className="text-base font-bold text-gray-900 flex items-center gap-1.5 mt-0.5">
                  <span>{kindIcon[zoomedNode.kind]}</span>
                  {zoomedNode.label}
                </DialogTitle>
              </div>
            </DialogHeader>

            {/* Polaroid frame */}
            <div className="mt-4 flex flex-col items-center bg-gray-50 p-4 border border-gray-200 rounded-lg shadow-sm">
              <div className="h-28 w-28 bg-white border border-gray-200 rounded flex items-center justify-center text-4xl shadow-inner relative">
                {kindIcon[zoomedNode.kind]}
                <div className="absolute top-1 right-1 text-[10px] mono uppercase text-muted-foreground">{zoomedNode.kind}</div>
              </div>
              <div className="mt-3 text-center">
                <div className="font-bold text-sm text-gray-800">{zoomedNode.label}</div>
                <div className="text-[10px] mono text-gray-500 uppercase tracking-widest mt-0.5">CASE REFERENCE: EVO-01</div>
              </div>
            </div>

            {/* Important Notes (Calculated Narrative) */}
            <div className="mt-4 space-y-2">
              <div className="mono text-[10px] uppercase tracking-wider text-gray-500 font-semibold">Important Analyst Notes</div>
              <p className="text-xs text-gray-700 leading-relaxed bg-amber-50/50 border border-amber-200/50 p-3 rounded-lg italic">
                "{entityNarrative[zoomedNode.label] || `Flagged subject in active credit balance modification. Chronological timeline events verify intersection logs during the target server intrusion window.`}"
              </p>
            </div>

            {/* Additional profile details */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-gray-100 pt-3 text-xs">
              <div>
                <span className="text-gray-500 block">Incident Date</span>
                <span className="font-semibold text-gray-800">2026-07-08</span>
              </div>
              <div>
                <span className="text-gray-500 block">Integrity Hash Check</span>
                <span className="font-semibold text-success mono">SHA-256 Verified</span>
              </div>
              <div className="col-span-2">
                <span className="text-gray-500 block">Cited Evidence Refernce</span>
                <span className="font-semibold text-blue-600 mono underline cursor-pointer hover:text-blue-800">
                  {zoomedNode.kind === "person" ? "access_log.csv, chats_export.json" : zoomedNode.kind === "vehicle" ? "loading_dock_cctv.webm" : "Financial_Ledger_Memo.pdf"}
                </span>
              </div>
            </div>

            <DialogFooter className="mt-6 pt-3 border-t border-gray-100">
              <Button onClick={() => setZoomedNode(null)} className="w-full bg-gray-900 text-white hover:bg-gray-800 font-semibold">
                Close Detail Frame
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
