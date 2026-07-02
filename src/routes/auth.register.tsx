import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell } from "./auth.login";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/auth/register")({
  head: () => ({ meta: [{ title: "Create account · EVIDENCE OS" }] }),
  component: () => (
    <AuthShell title="Create your workspace" subtitle="Join EVIDENCE OS">
      <form onSubmit={(e) => { e.preventDefault(); window.location.href = "/auth/verify"; }} className="space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="First name" />
          <Field label="Last name" />
        </div>
        <Field label="Work email" type="email" />
        <Field label="Organization" />
        <Field label="Password" type="password" />
        <Button className="w-full" size="lg">Create account</Button>
      </form>
      <div className="mt-6 text-center text-xs text-muted-foreground">
        Already have an account? <Link to="/auth/login" className="text-primary hover:underline">Sign in</Link>
      </div>
    </AuthShell>
  ),
});

function Field({ label, ...rest }: any) {
  return (
    <label className="block">
      <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <Input className="mt-1" {...rest} />
    </label>
  );
}
