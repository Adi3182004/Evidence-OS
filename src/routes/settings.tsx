import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  User,
  Building2,
  Shield,
  KeyRound,
  Bell,
  HardDrive,
  Plug,
  ScrollText,
  Palette,
  Users,
  Loader2,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { listAudit, getMyProfile } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { RelTime } from "@/components/shared/rel-time";

const sections = [
  { id: "profile", label: "Profile", icon: User },
  { id: "organization", label: "Organization", icon: Building2 },
  { id: "team", label: "Team & Roles", icon: Users },
  { id: "security", label: "Security", icon: Shield },
  { id: "api", label: "API Keys", icon: KeyRound },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "storage", label: "Storage", icon: HardDrive },
  { id: "integrations", label: "Integrations", icon: Plug },
  { id: "audit", label: "Audit Log", icon: ScrollText },
  { id: "appearance", label: "Appearance", icon: Palette },
] as const;

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings · EVIDENCE OS" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const [tab, setTab] = useState<(typeof sections)[number]["id"]>("profile");
  return (
    <div>
      <PageHeader
        eyebrow="Configuration"
        title="Settings"
        description="Manage your workspace, team, security, and integrations."
      />
      <div className="grid gap-6 p-6 md:grid-cols-[220px_1fr]">
        <nav className="space-y-1">
          {sections.map((s) => (
            <button
              key={s.id}
              onClick={() => setTab(s.id)}
              className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm transition ${tab === s.id ? "bg-surface-2 text-foreground" : "text-muted-foreground hover:bg-surface-1 hover:text-foreground"}`}
            >
              <s.icon className="h-4 w-4" /> {s.label}
            </button>
          ))}
        </nav>
        <div>
          {tab === "profile" && <Profile />}
          {tab === "organization" && <Organization />}
          {tab === "team" && <Team />}
          {tab === "security" && <Security />}
          {tab === "api" && <ApiKeys />}
          {tab === "notifications" && <NotificationsSettings />}
          {tab === "storage" && <StorageSettings />}
          {tab === "integrations" && <Integrations />}
          {tab === "audit" && <AuditLogSection />}
          {tab === "appearance" && <Appearance />}
        </div>
      </div>
    </div>
  );
}

function Section({ title, children, description }: any) {
  return (
    <GlassCard className="p-6">
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5 space-y-4">{children}</div>
    </GlassCard>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange?: (v: string) => void;
}) {
  return (
    <label className="block">
      <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <Input
        value={value}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        readOnly={!onChange}
        className="mt-1"
      />
    </label>
  );
}

function Profile() {
  const { data: profile } = useQuery({ queryKey: ["me-profile"], queryFn: getMyProfile });
  const [name, setName] = useState<string | null>(null);
  const displayName = name ?? profile?.display_name ?? "";
  const save = async () => {
    if (!profile) return;
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: displayName })
      .eq("id", profile.id);
    if (error) alert(error.message);
  };
  return (
    <Section title="Profile" description="Your personal information used across the platform.">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Display name" value={displayName} onChange={setName} />
        <Field label="Email" value={profile?.email ?? ""} />
        <Field label="Initials" value={profile?.initials ?? ""} />
        <Field label="User ID" value={profile?.id ?? ""} />
      </div>
      <div className="flex justify-end">
        <Button onClick={save} disabled={!profile}>
          Save changes
        </Button>
      </div>
    </Section>
  );
}
function Organization() {
  return (
    <Section title="Organization" description="Workspace metadata visible to your team.">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Name" value="EVIDENCE OS Workspace" />
        <Field label="Region" value="Cloud managed" />
        <Field label="Retention policy" value="7 years" />
        <Field label="Encryption" value="AES-256 at rest, TLS 1.3 in transit" />
      </div>
    </Section>
  );
}

function Team() {
  const { data: profiles = [], isLoading } = useQuery({
    queryKey: ["all-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: roles = [] } = useQuery({
    queryKey: ["all-roles"],
    queryFn: async () => {
      const { data } = await supabase.from("user_roles").select("*");
      return data ?? [];
    },
  });
  const roleByUser = new Map<string, string>();
  roles.forEach((r: any) => roleByUser.set(r.user_id, r.role));
  return (
    <Section title="Team & roles" description="Every account with access to this workspace.">
      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> loading team…
        </div>
      ) : (
        <div className="overflow-hidden rounded-md border border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface-1/60">
              <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-2 text-left font-medium">Member</th>
                <th className="px-4 py-2 text-left font-medium">Email</th>
                <th className="px-4 py-2 text-left font-medium">Role</th>
                <th className="px-4 py-2 text-left font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {profiles.map((u: any) => (
                <tr key={u.id}>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2">
                      <div className="mono flex h-6 w-6 items-center justify-center rounded-full bg-surface-2 text-[10px] uppercase text-primary">
                        {u.initials ?? u.email?.slice(0, 2)}
                      </div>
                      <span>{u.display_name}</span>
                    </div>
                  </td>
                  <td className="mono px-4 py-2 text-xs text-muted-foreground">{u.email}</td>
                  <td className="mono px-4 py-2 text-[11px] uppercase tracking-wider">
                    {roleByUser.get(u.id) ?? "investigator"}
                  </td>
                  <td className="mono px-4 py-2 text-xs text-muted-foreground">
                    <RelTime iso={u.created_at} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex justify-end">
        <Button disabled>Invite member (workspace admin only)</Button>
      </div>
    </Section>
  );
}
function Security() {
  const { user } = useAuth();
  return (
    <Section title="Security" description="Sign-in methods, active session, and password reset.">
      <div className="flex items-center justify-between rounded-md border border-border p-3">
        <div>
          <div className="text-sm font-medium">Current session</div>
          <div className="mono text-[10.5px] text-muted-foreground">{user?.email}</div>
        </div>
        <Button variant="outline" size="sm" onClick={() => supabase.auth.signOut()}>
          Sign out
        </Button>
      </div>
      <div className="flex items-center justify-between rounded-md border border-border p-3">
        <div>
          <div className="text-sm font-medium">Password</div>
          <div className="text-xs text-muted-foreground">Send yourself a reset email.</div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            if (user?.email) await supabase.auth.resetPasswordForEmail(user.email);
            alert("Reset email sent");
          }}
        >
          Reset password
        </Button>
      </div>
    </Section>
  );
}
function ApiKeys() {
  return (
    <Section
      title="API keys"
      description="Programmatic access to the EVIDENCE OS API. Rotate frequently and scope by case."
    >
      <div className="rounded-md border border-border p-6 text-center text-sm text-muted-foreground">
        API key management is coming soon. Contact your workspace admin to provision programmatic
        credentials.
      </div>
    </Section>
  );
}
function NotificationsSettings() {
  return (
    <Section title="Notifications" description="Choose what to be notified about and how.">
      {[
        "Processing completed",
        "Report ready",
        "Mentions",
        "New evidence uploaded",
        "Case status changes",
      ].map((l) => (
        <div
          key={l}
          className="flex items-center justify-between rounded-md border border-border p-3"
        >
          <span className="text-sm">{l}</span>
          <div className="flex gap-2 text-xs text-muted-foreground">In-app · Email</div>
        </div>
      ))}
    </Section>
  );
}
function StorageSettings() {
  const { data: total } = useQuery({
    queryKey: ["storage-total"],
    queryFn: async () => {
      const { data } = await supabase.from("evidence").select("size");
      return (data ?? []).reduce((s: number, e: any) => s + Number(e.size ?? 0), 0);
    },
  });
  const gb = ((total ?? 0) / 1024 / 1024 / 1024).toFixed(2);
  return (
    <Section
      title="Storage"
      description={`${gb} GB used across all cases. Auto-archival active for evidence older than 3 years.`}
    />
  );
}
function Integrations() {
  return (
    <Section
      title="Integrations"
      description="Connect EVIDENCE OS to your identity, storage, and communications stack."
    >
      {[
        "Okta SSO",
        "Azure AD",
        "S3-compatible cold storage",
        "Slack alerts",
        "Microsoft Teams",
      ].map((n) => (
        <div
          key={n}
          className="flex items-center justify-between rounded-md border border-border p-3"
        >
          <span className="text-sm">{n}</span>
          <Button size="sm" variant="outline">
            Configure
          </Button>
        </div>
      ))}
    </Section>
  );
}
function AuditLogSection() {
  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["audit-log"],
    queryFn: () => listAudit(),
  });
  return (
    <Section title="Audit log" description="Immutable record of user and system actions.">
      {isLoading ? (
        <div className="text-sm text-muted-foreground">
          <Loader2 className="inline h-4 w-4 animate-spin" /> loading…
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          No audit entries recorded yet.
        </div>
      ) : (
        <div className="max-h-[560px] overflow-y-auto rounded-md border border-border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface-1/80 backdrop-blur">
              <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-2 text-left">When</th>
                <th className="px-4 py-2 text-left">Actor</th>
                <th className="px-4 py-2 text-left">Verb</th>
                <th className="px-4 py-2 text-left">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {entries.map((e) => (
                <tr key={e.id}>
                  <td className="mono px-4 py-2 text-xs text-muted-foreground">
                    <RelTime iso={e.created_at} />
                  </td>
                  <td className="mono px-4 py-2 text-xs">{e.actor_id?.slice(0, 8) ?? "system"}</td>
                  <td className="mono px-4 py-2 text-xs uppercase">{e.verb}</td>
                  <td className="mono px-4 py-2 text-xs text-muted-foreground">{e.target}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}
function Appearance() {
  return (
    <Section
      title="Appearance"
      description="EVIDENCE OS is optimized for dark environments. Light mode coming to future releases."
    />
  );
}
