import { useEffect, type ReactNode } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

const PUBLIC_PREFIXES = ["/auth"];

/** Synchronous localStorage check — survives SSR hydration mismatch */
function isLocalDemoAuthenticated(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (localStorage.getItem("EVIDENCEOS_MODE") !== "local_demo") return false;
    const s = localStorage.getItem("EVIDENCEOS_SESSION");
    if (!s) return false;
    const parsed = JSON.parse(s);
    return !!(parsed?.access_token && parsed?.user);
  } catch {
    return false;
  }
}

export function AuthGate({ children }: { children: ReactNode }) {
  const { isAuthenticated: reactIsAuthenticated, initialized } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const isPublic = PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));

  // Use localStorage as the canonical source — React state may lag due to SSR hydration
  const isAuthenticated = reactIsAuthenticated || isLocalDemoAuthenticated();

  useEffect(() => {
    if (!initialized) return;
    if (!isAuthenticated && !isPublic) navigate({ to: "/auth/login" });
    if (isAuthenticated && pathname.startsWith("/auth") && pathname !== "/auth/verify") {
      navigate({ to: "/dashboard" });
    }
  }, [initialized, isAuthenticated, isPublic, pathname, navigate]);

  if (!initialized && !isLocalDemoAuthenticated()) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!isAuthenticated && !isPublic) return null;
  return <>{children}</>;
}

