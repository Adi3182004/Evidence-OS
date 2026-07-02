import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/shared/page-header";
import { TimelineTrack } from "@/features/timeline/timeline-track";
import { timelineEvents } from "@/lib/mock-data";

export const Route = createFileRoute("/timeline")({
  head: () => ({ meta: [{ title: "Timeline · EVIDENCE OS" }] }),
  component: () => (
    <div>
      <PageHeader
        eyebrow="Interactive Timeline"
        title="Global timeline"
        description="Every event across every investigation, correlated on a single timeline. Zoom, filter, and jump between related evidence."
      />
      <div className="p-6"><TimelineTrack events={timelineEvents} /></div>
    </div>
  ),
});
