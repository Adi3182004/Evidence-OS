import { useEffect, useState } from "react";
import { relTime } from "@/lib/format";

/**
 * SSR-safe relative time. Renders a stable ISO date on the server & first
 * client render, then swaps to "x m ago" after hydration.
 */
export function RelTime({ iso }: { iso: string }) {
  const [label, setLabel] = useState(() => iso.slice(0, 10));
  useEffect(() => {
    setLabel(relTime(iso));
    const id = setInterval(() => setLabel(relTime(iso)), 60_000);
    return () => clearInterval(id);
  }, [iso]);
  return <span suppressHydrationWarning>{label}</span>;
}
