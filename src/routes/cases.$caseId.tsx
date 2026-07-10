import { createFileRoute } from "@tanstack/react-router";
import { RealCaseWorkspace } from "@/features/cases/real-case-workspace";

export const Route = createFileRoute("/cases/$caseId")({
  head: () => ({ meta: [{ title: "Case Details · EVIDENCE OS" }] }),
  notFoundComponent: () => (
    <div className="p-10 text-center text-muted-foreground">Case not found.</div>
  ),
  component: CaseWorkspaceRoute,
});

function CaseWorkspaceRoute() {
  const { caseId } = Route.useParams();
  return <RealCaseWorkspace caseId={caseId} />;
}
