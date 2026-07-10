import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useCaseRealtime(caseId: string) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!caseId) return;
    const filter = `case_id=eq.${caseId}`;
    const channel = supabase
      .channel(`case-${caseId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "evidence", filter }, () =>
        qc.invalidateQueries({ queryKey: ["evidence", caseId] }),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "timeline_events", filter },
        () => qc.invalidateQueries({ queryKey: ["timeline", caseId] }),
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter }, () =>
        qc.invalidateQueries({ queryKey: ["tasks", caseId] }),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "processing_jobs", filter },
        () => qc.invalidateQueries({ queryKey: ["jobs", caseId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [caseId, qc]);
}
