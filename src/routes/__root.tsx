import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import appCss from "../styles.css?url";
import { reportEvidenceOsError } from "../lib/evidence-os-error-reporting";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { TopBar } from "@/components/layout/top-bar";
import { Toaster } from "@/components/ui/sonner";
import { AuthGate } from "@/components/auth/auth-gate";
import { TutorialOverlay } from "@/components/onboarding/tutorial-overlay";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background bg-grid px-4">
      <div className="glass-panel max-w-md rounded-xl p-8 text-center">
        <div className="mono text-xs uppercase tracking-[0.2em] text-primary">Signal lost</div>
        <h1 className="mt-2 text-6xl font-semibold gradient-text">404</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          This record does not exist, has been sealed, or you don't have clearance to view it.
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
        >
          Return to dashboard
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportEvidenceOsError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background bg-grid px-4">
      <div className="glass-panel max-w-md rounded-xl p-8 text-center">
        <div className="mono text-xs uppercase tracking-[0.2em] text-destructive">
          Runtime exception
        </div>
        <h1 className="mt-2 text-xl font-semibold">This surface failed to load</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Retry the operation or return to a known-good route.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Retry
          </button>
          <a href="/dashboard" className="rounded-md border border-border px-4 py-2 text-sm">
            Dashboard
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "EVIDENCE OS — Investigation Intelligence Platform" },
      {
        name: "description",
        content:
          "EVIDENCE OS is the operating system for modern investigations: case management, AI-assisted evidence processing, interactive timelines, and knowledge graphs for forensics, security, journalism, and compliance teams.",
      },
      { name: "author", content: "EVIDENCE OS" },
      { property: "og:title", content: "EVIDENCE OS — Investigation Intelligence Platform" },
      {
        property: "og:description",
        content:
          "Case management, AI evidence processing, timelines, and knowledge graphs for investigation teams.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body className="dark">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const isChrome = !pathname.startsWith("/auth") && pathname !== "/";

  return (
    <QueryClientProvider client={queryClient}>
      <AuthGate>
        {isChrome ? (
          <SidebarProvider>
            <div className="dark flex min-h-screen w-full bg-background text-foreground">
              <AppSidebar />
              <div className="flex min-w-0 flex-1 flex-col">
                <TopBar />
                <main className="min-w-0 flex-1">
                  <Outlet />
                </main>
              </div>
            </div>
            <TutorialOverlay />
            <Toaster theme="dark" />
          </SidebarProvider>
        ) : (
          <div className="dark min-h-screen w-full bg-background text-foreground">
            <Outlet />
            <Toaster theme="dark" />
          </div>
        )}
      </AuthGate>
    </QueryClientProvider>
  );
}
