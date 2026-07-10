import { cn } from "@/lib/utils";
import type { Priority, CaseStatus, EvidenceStatus, ProcessingStage } from "@/lib/types";

const priorityStyles: Record<Priority, string> = {
  low: "bg-info/15 text-info border-info/30",
  medium: "bg-warning/15 text-warning border-warning/30",
  high: "bg-destructive/15 text-destructive border-destructive/30",
  critical:
    "bg-critical/20 text-critical border-critical/40 shadow-[0_0_18px_oklch(0.60_0.25_15/0.35)]",
};
const statusStyles: Record<CaseStatus, string> = {
  open: "bg-info/15 text-info border-info/30",
  active: "bg-success/15 text-success border-success/30",
  pending: "bg-warning/15 text-warning border-warning/30",
  closed: "bg-muted text-muted-foreground border-border",
  archived: "bg-muted text-muted-foreground border-border",
};
const evidenceStyles: Record<EvidenceStatus, string> = {
  new: "bg-info/15 text-info border-info/30",
  verified: "bg-success/15 text-success border-success/30",
  flagged: "bg-warning/15 text-warning border-warning/30",
  "chain-broken": "bg-destructive/15 text-destructive border-destructive/30",
};
const processingStyles: Record<ProcessingStage, string> = {
  uploaded: "bg-muted text-muted-foreground border-border",
  queued: "bg-info/15 text-info border-info/30",
  processing: "bg-primary/15 text-primary border-primary/30",
  completed: "bg-success/15 text-success border-success/30",
  failed: "bg-destructive/15 text-destructive border-destructive/30",
  cancelled: "bg-muted text-muted-foreground border-border",
};

function Pill({ label, cls }: { label: string; cls: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10.5px] font-medium uppercase tracking-wider",
        cls,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
export const PriorityBadge = ({ value }: { value: Priority }) => (
  <Pill label={value} cls={priorityStyles[value]} />
);
export const CaseStatusBadge = ({ value }: { value: CaseStatus }) => (
  <Pill label={value} cls={statusStyles[value]} />
);
export const EvidenceStatusBadge = ({ value }: { value: EvidenceStatus }) => (
  <Pill label={(value || "new").replace("-", " ")} cls={evidenceStyles[value || "new"]} />
);
export const ProcessingBadge = ({ value }: { value: ProcessingStage }) => (
  <Pill label={value} cls={processingStyles[value]} />
);
