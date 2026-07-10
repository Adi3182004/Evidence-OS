import { useEffect, useState } from "react";
import { relTime } from "@/lib/format";

/**
 * SSR-safe relative time. Renders a stable ISO date on the server & first
 * client render, then swaps to "x m ago" after hydration.
 */
export function RelTime({ iso }: { iso?: string | null }) {
  const [label, setLabel] = useState(() => {
    if (iso === null || iso === undefined || iso === "") {
      return "Unknown";
    }
    const t = new Date(iso).getTime();
    if (isNaN(t)) {
      return "Unknown";
    }
    return iso.slice(0, 10);
  });

  useEffect(() => {
    if (iso === null || iso === undefined || iso === "") {
      setLabel("Unknown");
      return;
    }
    const t = new Date(iso).getTime();
    if (isNaN(t)) {
      setLabel("Unknown");
      return;
    }

    setLabel(relTime(iso));
    const id = setInterval(() => setLabel(relTime(iso)), 60_000);
    return () => clearInterval(id);
  }, [iso]);

  return <span suppressHydrationWarning>{label}</span>;
}
