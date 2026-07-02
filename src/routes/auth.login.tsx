import { createFileRoute, Link } from "@tanstack/react-router";
import { Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/auth/login")({
  head: () => ({ meta: [{ title: "Sign in · EVIDENCE OS" }] }),
  component: () => (
    <AuthShell title="Sign in" subtitle="Access your investigation workspace">
      <form onSubmit={(e) => { e.preventDefault(); window.location.href = "/dashboard"; }} className="space-y-3">
        <Field label="Work email" type="email" placeholder="you@organization.com" />
        <Field label="Password" type="password" />
        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 text-muted-foreground"><input type="checkbox" className="accent-primary" /> Remember this device</label>
          <Link to="/auth/forgot" className="text-primary hover:underline">Forgot password?</Link>
        </div>
        <Button className="w-full" size="lg">Continue</Button>
      </form>
      <div className="mt-6 text-center text-xs text-muted-foreground">
        No account? <Link to="/auth/register" className="text-primary hover:underline">Create one</Link>
      </div>
    </AuthShell>
  ),
});

export function AuthShell({ title, subtitle, children }: any) {
  return (
    <div className="grid min-h-screen bg-grid lg:grid-cols-2">
      <div className="hidden flex-col justify-between border-r border-border bg-surface-1/40 p-10 lg:flex">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-md" style={{ background: "var(--gradient-primary)", boxShadow: "var(--glow-primary)" }}>
            <Shield className="h-4 w-4 text-background" strokeWidth={2.5} />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight">EVIDENCE OS</div>
            <div className="mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Intelligence Platform</div>
          </div>
        </div>
        <div>
          <h2 className="text-4xl font-semibold tracking-tight gradient-text">The operating system for modern investigations.</h2>
          <p className="mt-4 max-w-md text-sm text-muted-foreground">Case management, AI-assisted evidence processing, interactive timelines, and knowledge graphs — engineered for forensics, security, journalism, and compliance teams.</p>
          <div className="mono mt-6 grid grid-cols-3 gap-4 text-[10.5px] uppercase tracking-wider text-muted-foreground">
            <div><div className="mb-1 text-2xl font-semibold text-foreground normal-case tracking-tight">SOC 2</div>Type II</div>
            <div><div className="mb-1 text-2xl font-semibold text-foreground normal-case tracking-tight">GDPR</div>Ready</div>
            <div><div className="mb-1 text-2xl font-semibold text-foreground normal-case tracking-tight">FIPS 140-2</div>Encryption</div>
          </div>
        </div>
        <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">© 2026 EVIDENCE OS · All communications encrypted</div>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="glass-panel w-full max-w-md rounded-xl p-8">
          <div className="mono text-[10.5px] uppercase tracking-[0.2em] text-primary">{subtitle}</div>
          <h1 className="mt-1 text-2xl font-semibold">{title}</h1>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, ...rest }: any) {
  return (
    <label className="block">
      <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <Input className="mt-1" {...rest} />
    </label>
  );
}
