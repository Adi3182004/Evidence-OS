import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell } from "./auth.login";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/auth/forgot")({
  head: () => ({ meta: [{ title: "Reset password · EVIDENCE OS" }] }),
  component: ForgotPage,
});

function ForgotPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    setSent(true);
    toast.success("Recovery link sent");
  }

  return (
    <AuthShell title="Reset password" subtitle="Account recovery">
      {sent ? (
        <p className="text-sm text-muted-foreground">
          Check your inbox for a secure link to reset your password.
        </p>
      ) : (
        <>
          <p className="mb-4 text-sm text-muted-foreground">
            Enter your work email and we'll send you a secure recovery link.
          </p>
          <form onSubmit={onSubmit} className="space-y-3">
            <label className="block">
              <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                Work email
              </div>
              <Input
                className="mt-1"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <Button className="w-full" size="lg" disabled={loading}>
              {loading ? "Sending…" : "Send recovery link"}
            </Button>
          </form>
        </>
      )}
      <div className="mt-6 text-center text-xs text-muted-foreground">
        <Link to="/auth/login" className="text-primary hover:underline">
          Back to sign in
        </Link>
      </div>
    </AuthShell>
  );
}
