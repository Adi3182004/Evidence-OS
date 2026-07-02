import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/shared/page-header";
import { GraphCanvas } from "@/features/graph/graph-canvas";

export const Route = createFileRoute("/graph")({
  head: () => ({ meta: [{ title: "Knowledge Graph · EVIDENCE OS" }] }),
  component: () => (
    <div>
      <PageHeader
        eyebrow="Entity Intelligence"
        title="Knowledge graph"
        description="Interactive visualization of people, organizations, vehicles, communications, and events across the case corpus."
      />
      <div className="p-6"><GraphCanvas /></div>
    </div>
  ),
});
