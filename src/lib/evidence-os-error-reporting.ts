type EvidenceOsErrorOptions = {
  mechanism?: "manual" | "onerror" | "unhandledrejection" | "react_error_boundary";
  handled?: boolean;
  severity?: "error" | "warning" | "info";
};

type EvidenceOsEvents = {
  captureException?: (
    error: unknown,
    context?: Record<string, unknown>,
    options?: EvidenceOsErrorOptions,
  ) => void;
};

declare global {
  interface Window {
    __evidenceOsEvents?: EvidenceOsEvents;
  }
}

export function reportEvidenceOsError(error: unknown, context: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  window.__evidenceOsEvents?.captureException?.(
    error,
    {
      source: "react_error_boundary",
      route: window.location.pathname,
      ...context,
    },
    {
      mechanism: "react_error_boundary",
      handled: false,
      severity: "error",
    },
  );
}
