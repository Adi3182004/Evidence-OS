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
  const [session, setSession] = useState<Session | null>(null);
  const [initialized, setInitialized] = useState(false);
  const router = useRouter();
  const qc = useQueryClient();

  useEffect(() => {
    const isDemo =
      typeof window !== "undefined" && localStorage.getItem("EVIDENCEOS_MODE") === "local_demo";

    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        setSession(s);
        router.invalidate();
        qc.invalidateQueries();
      } else if (event === "SIGNED_OUT") {
        setSession(null);
        router.invalidate();
      }
    });

    if (isDemo) {
      const sessionStr = localStorage.getItem("EVIDENCEOS_SESSION");
      if (!sessionStr) {
        setSession(null);
        setInitialized(true);
      } else {
        let token = "";
        try {
          token = JSON.parse(sessionStr)?.access_token || "";
        } catch (e) {
          console.error(e);
        }

        if (!token) {
          localStorage.removeItem("EVIDENCEOS_SESSION");
          localStorage.removeItem("EVIDENCEOS_MODE");
          setSession(null);
          setInitialized(true);
        } else {
          // Verify with backend verify endpoint
          fetch("http://localhost:8000/api/v1/auth/verify", {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          })
            .then((res) => {
              if (res.ok) {
                return res.json();
              } else {
                throw new Error("Invalid token");
              }
            })
            .then((resData) => {
              const verifiedSession = resData.data.session;
              setSession(verifiedSession);
              setInitialized(true);
            })
            .catch(() => {
              // Clear forged/expired session
              localStorage.removeItem("EVIDENCEOS_SESSION");
              localStorage.removeItem("EVIDENCEOS_MODE");
              setSession(null);
              setInitialized(true);
              router.invalidate();
            });
        }
      }
    } else {
      supabase.auth.getSession().then(({ data }) => {
        setSession(data.session);
        setInitialized(true);
      });
    }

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
