import { useEffect, type ReactNode } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

const PUBLIC_PREFIXES = ["/auth"];

export function AuthGate({ children }: { children: ReactNode }) {
  const { isAuthenticated, initialized } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const isPublic = pathname === "/" || PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));

  useEffect(() => {
    if (!initialized) return;
    if (!isAuthenticated && !isPublic) navigate({ to: "/auth/login" });
    if (isAuthenticated && pathname.startsWith("/auth") && pathname !== "/auth/verify") {
      navigate({ to: "/dashboard" });
    }
  }, [initialized, isAuthenticated, isPublic, pathname, navigate]);

  if (!initialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!isAuthenticated && !isPublic) return null;
  return <>{children}</>;
}
