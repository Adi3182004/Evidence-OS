import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { evidenceOs } from "@/integrations/evidence-os";
import { toast } from "sonner";

export const Route = createFileRoute("/auth/login")({
  head: () => ({ meta: [{ title: "Sign in · EVIDENCE OS" }] }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    localStorage.removeItem("EVIDENCEOS_MODE");
    localStorage.removeItem("evidenceos_interactive_tour_done"); // Reset so new sessions get the onboarding tour
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return toast.error(error.message);
    navigate({ to: "/dashboard" });
  }

  async function onDemoLogin() {
    setLoading(true);
    localStorage.setItem("EVIDENCEOS_MODE", "local_demo");
    localStorage.setItem("evidenceos_interactive_tour_done", "1"); // Disable tour overlay for demo
    const { error } = await supabase.auth.signInWithPassword({
      email: "analyst@evidenceos.demo",
      password: "password123"
    });
    setLoading(false);
    if (error) {
      return toast.error("Interactive demo credentials mismatch. Ensure case database is seeded.");
    }
    toast.success("Lead Investigator session launched!");
    navigate({ to: "/dashboard" });
  }

  async function onGoogle() {
    const result = await evidenceOs.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) toast.error("Google sign-in failed");
  }

  return (
    <AuthShell title="Sign in" subtitle="Access your investigation workspace">
      <div className="mb-4">
        <Button
          type="button"
          onClick={onDemoLogin}
          className="w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-semibold flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition"
          size="lg"
          disabled={loading}
        >
          <Shield className="h-4.5 w-4.5 text-amber-100" />
          Launch Interactive Demo Account
        </Button>
      </div>

      <div className="my-4 flex items-center gap-3 text-[10.5px] uppercase tracking-wider text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or sign in with password
        <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={onSubmit} className="space-y-3">
        <Field
          label="Work email"
          type="email"
          value={email}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
          required
        />
        <Field
          label="Password"
          type="password"
          value={password}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
          required
        />
        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 text-muted-foreground">
            <input type="checkbox" className="accent-primary" /> Remember this device
          </label>
          <Link to="/auth/forgot" className="text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button className="w-full" size="lg" disabled={loading}>
          {loading ? "Signing in…" : "Continue"}
        </Button>
      </form>
      <div className="my-4 flex items-center gap-3 text-[10.5px] uppercase tracking-wider text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <Button type="button" variant="outline" className="w-full" size="lg" onClick={onGoogle}>
        <GoogleGlyph /> Continue with Google
      </Button>
      <div className="mt-6 text-center text-xs text-muted-foreground">
        No account?{" "}
        <Link to="/auth/register" className="text-primary hover:underline">
          Create one
        </Link>
      </div>
    </AuthShell>
  );
}

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-grid lg:grid-cols-2">
      <div className="hidden flex-col justify-between border-r border-border bg-surface-1/40 p-10 lg:flex">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-md overflow-hidden"
            style={{ background: "transparent" }}
          >
            <img src="/logo.png" alt="EvidenceOS" className="h-9 w-9 object-contain" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight">EVIDENCE OS</div>
            <div className="mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Intelligence Platform
            </div>
          </div>
        </div>
        <div>
          <h2 className="text-4xl font-semibold tracking-tight gradient-text">
            The operating system for modern investigations.
          </h2>
          <p className="mt-4 max-w-md text-sm text-muted-foreground">
            Case management, AI-assisted evidence processing, interactive timelines, and knowledge
            graphs — engineered for forensics, security, journalism, and compliance teams.
          </p>
          <div className="mono mt-6 grid grid-cols-3 gap-4 text-[10.5px] uppercase tracking-wider text-muted-foreground">
            <div>
              <div className="mb-1 text-2xl font-semibold text-foreground normal-case tracking-tight">
                SOC 2
              </div>
              Type II
            </div>
            <div>
              <div className="mb-1 text-2xl font-semibold text-foreground normal-case tracking-tight">
                GDPR
              </div>
              Ready
            </div>
            <div>
              <div className="mb-1 text-2xl font-semibold text-foreground normal-case tracking-tight">
                FIPS 140-2
              </div>
              Encryption
            </div>
          </div>
        </div>
        <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
          © 2026 EVIDENCE OS · All communications encrypted
        </div>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="glass-panel w-full max-w-md rounded-xl p-8">
          <div className="mono text-[10.5px] uppercase tracking-[0.2em] text-primary">
            {subtitle}
          </div>
          <h1 className="mt-1 text-2xl font-semibold">{title}</h1>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

function Field({ label, ...rest }: FieldProps) {
  return (
    <label className="block">
      <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <Input className="mt-1" {...rest} />
    </label>
  );
}
