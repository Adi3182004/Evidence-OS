import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell } from "./auth.login";
import { Button } from "@/components/ui/button";
import { MailCheck } from "lucide-react";

export const Route = createFileRoute("/auth/verify")({
  head: () => ({ meta: [{ title: "Verify email · EVIDENCE OS" }] }),
  component: () => (
    <AuthShell title="Check your inbox" subtitle="Email verification">
      <div className="flex flex-col items-center py-6 text-center">
        <div
          className="flex h-14 w-14 items-center justify-center rounded-full"
          style={{ background: "var(--gradient-primary)", boxShadow: "var(--glow-primary)" }}
        >
          <MailCheck className="h-6 w-6 text-background" />
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          We've sent a verification link to your work email. It expires in 24 hours.
        </p>
      </div>
      <Button className="w-full" size="lg" asChild>
        <Link to="/dashboard">I've verified — continue</Link>
      </Button>
      <div className="mt-6 text-center text-xs text-muted-foreground">
        Didn't get the email? <button className="text-primary hover:underline">Resend</button>
      </div>
    </AuthShell>
  ),
});
