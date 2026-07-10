import { reportEvidenceOsError } from "./evidence-os-error-reporting";

/** @deprecated Use reportEvidenceOsError instead */
export function reportLovableError(error: unknown, context: Record<string, unknown> = {}) {
  return reportEvidenceOsError(error, context);
}
