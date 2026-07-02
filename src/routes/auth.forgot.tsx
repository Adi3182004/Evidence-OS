import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell } from "./auth.login";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/auth/forgot")({
  head: () => ({ meta: [{ title: "Reset password · EVIDENCE OS" }] }),
  component: () => (
    <AuthShell title="Reset password" subtitle="Account recovery">
      <p className="mb-4 text-sm text-muted-foreground">Enter your work email and we'll send you a secure recovery link.</p>
      <form onSubmit={(e) => { e.preventDefault(); window.location.href = "/auth/login"; }} className="space-y-3">
        <label className="block">
          <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">Work email</div>
          <Input className="mt-1" type="email" />
        </label>
        <Button className="w-full" size="lg">Send recovery link</Button>
      </form>
      <div className="mt-6 text-center text-xs text-muted-foreground">
        <Link to="/auth/login" className="text-primary hover:underline">Back to sign in</Link>
      </div>
    </AuthShell>
  ),
});
