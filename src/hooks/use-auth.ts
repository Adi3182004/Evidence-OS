import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session, User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";

export interface Profile {
  id: string;
  display_name: string;
  email: string | null;
  organization: string | null;
  avatar_url: string | null;
  initials: string | null;
  avatar_color: string | null;
}

export function useAuth() {
  const [session, setSession] = useState<Session | null>(() => {
    if (typeof window !== "undefined" && localStorage.getItem("EVIDENCEOS_MODE") === "local_demo") {
      const s = localStorage.getItem("EVIDENCEOS_SESSION");
      if (s) {
        try {
          return JSON.parse(s);
        } catch (e) {}
      }
    }
    return null;
  });
  const [initialized, setInitialized] = useState(() => {
    if (typeof window !== "undefined" && localStorage.getItem("EVIDENCEOS_MODE") === "local_demo") {
      return true;
    }
    return false;
  });
  const router = useRouter();
  const qc = useQueryClient();

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        router.invalidate();
        if (event !== "SIGNED_OUT") qc.invalidateQueries();
      }
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setInitialized(true);
    });
    return () => sub.subscription.unsubscribe();
  }, [router, qc]);

  return {
    session,
    user: session?.user as User | undefined,
    initialized,
    isAuthenticated: !!session,
  };
}

export async function signOut() {
  await supabase.auth.signOut();
}
