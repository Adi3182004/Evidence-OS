import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AuthShell } from "./auth.login";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/auth/register")({
  head: () => ({ meta: [{ title: "Create account · EVIDENCE OS" }] }),
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    organization: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const displayName = `${form.firstName} ${form.lastName}`.trim();
    localStorage.removeItem("EVIDENCEOS_MODE");
    localStorage.removeItem("evidenceos_interactive_tour_done"); // Reset to force onboarding tour for normal signup!
    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { display_name: displayName, organization: form.organization },
      },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Account created successfully!");
    navigate({ to: "/dashboard" });
  }

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <AuthShell title="Create your workspace" subtitle="Join EVIDENCE OS">
      <form onSubmit={onSubmit} className="space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="First name" value={form.firstName} onChange={set("firstName")} required />
          <Field label="Last name" value={form.lastName} onChange={set("lastName")} required />
        </div>
        <Field
          label="Work email"
          type="email"
          value={form.email}
          onChange={set("email")}
          required
        />
        <Field label="Organization" value={form.organization} onChange={set("organization")} />
        <Field
          label="Password"
          type="password"
          value={form.password}
          onChange={set("password")}
          required
          minLength={8}
        />
        <Button className="w-full" size="lg" disabled={loading}>
          {loading ? "Creating…" : "Create account"}
        </Button>
      </form>
      <div className="mt-6 text-center text-xs text-muted-foreground">
        Already have an account?{" "}
        <Link to="/auth/login" className="text-primary hover:underline">
          Sign in
        </Link>
      </div>
    </AuthShell>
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
