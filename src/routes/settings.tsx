import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { User, Building2, Shield, KeyRound, Bell, HardDrive, Plug, ScrollText, Palette, Users } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { users, currentUser } from "@/lib/mock-data";
import { Avatar } from "@/components/shared/avatar";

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
  component: () => {
    const [tab, setTab] = useState<(typeof sections)[number]["id"]>("profile");
    return (
      <div>
        <PageHeader eyebrow="Configuration" title="Settings" description="Manage your workspace, team, security, and integrations." />
        <div className="grid gap-6 p-6 md:grid-cols-[220px_1fr]">
          <nav className="space-y-1">
            {sections.map((s) => (
              <button key={s.id} onClick={() => setTab(s.id)} className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm transition ${tab === s.id ? "bg-surface-2 text-foreground" : "text-muted-foreground hover:bg-surface-1 hover:text-foreground"}`}>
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
            {tab === "audit" && <AuditLog />}
            {tab === "appearance" && <Appearance />}
          </div>
        </div>
      </div>
    );
  },
});

function Section({ title, children, description }: any) {
  return (
    <GlassCard className="p-6">
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5 space-y-4">{children}</div>
    </GlassCard>
  );
}

function Field({ label, defaultValue }: any) {
  return (
    <label className="block">
      <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <Input defaultValue={defaultValue} className="mt-1" />
    </label>
  );
}

function Profile() {
  return (
    <Section title="Profile" description="Your personal information used across the platform.">
      <div className="flex items-center gap-4">
        <Avatar initials={currentUser.initials} color={currentUser.avatarColor} size={56} />
        <div><Button variant="outline" size="sm">Change avatar</Button></div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Full name" defaultValue={currentUser.name} />
        <Field label="Email" defaultValue={currentUser.email} />
        <Field label="Role" defaultValue={currentUser.role} />
        <Field label="Timezone" defaultValue="Europe/Zurich" />
      </div>
      <div className="flex justify-end"><Button>Save changes</Button></div>
    </Section>
  );
}
function Organization() {
  return (
    <Section title="Organization" description="Workspace metadata visible to your team.">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Name" defaultValue="Argos Forensics" />
        <Field label="Slug" defaultValue="argos-forensics" />
        <Field label="Region" defaultValue="EU-1 (Zurich)" />
        <Field label="Retention policy" defaultValue="7 years" />
      </div>
    </Section>
  );
}
function Team() {
  return (
    <Section title="Team & roles" description="Members of your workspace and their permissions.">
      <div className="overflow-hidden rounded-md border border-border">
        <table className="w-full text-sm">
          <thead className="bg-surface-1/60"><tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
            <th className="px-4 py-2 text-left font-medium">Member</th>
            <th className="px-4 py-2 text-left font-medium">Email</th>
            <th className="px-4 py-2 text-left font-medium">Role</th>
          </tr></thead>
          <tbody className="divide-y divide-border">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-2"><div className="flex items-center gap-2"><Avatar initials={u.initials} color={u.avatarColor} size={24} /><span>{u.name}</span></div></td>
                <td className="mono px-4 py-2 text-xs text-muted-foreground">{u.email}</td>
                <td className="mono px-4 py-2 text-[11px] uppercase tracking-wider">{u.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-end"><Button>Invite member</Button></div>
    </Section>
  );
}
function Security() {
  return (
    <Section title="Security" description="Two-factor authentication, active sessions, and password policy.">
      <div className="flex items-center justify-between rounded-md border border-border p-3">
        <div><div className="text-sm font-medium">Two-factor authentication</div><div className="text-xs text-muted-foreground">Required for administrator accounts.</div></div>
        <Button variant="outline" size="sm">Enabled</Button>
      </div>
      <div className="flex items-center justify-between rounded-md border border-border p-3">
        <div><div className="text-sm font-medium">Active sessions</div><div className="text-xs text-muted-foreground">3 devices signed in.</div></div>
        <Button variant="outline" size="sm">Review</Button>
      </div>
    </Section>
  );
}
function ApiKeys() {
  return (
    <Section title="API keys" description="Programmatic access to the EVIDENCE OS API.">
      <div className="rounded-md border border-border">
        {[["prod-svc-ingest","EOS_LIVE_a1f4…9e02"],["ci-runner","EOS_TEST_44c0…76dd"]].map(([n, k]) => (
          <div key={n} className="flex items-center gap-3 border-b border-border p-3 last:border-b-0">
            <div><div className="text-sm">{n}</div><div className="mono text-[10.5px] text-muted-foreground">{k}</div></div>
            <Button size="sm" variant="ghost" className="ml-auto">Revoke</Button>
          </div>
        ))}
      </div>
      <div className="flex justify-end"><Button>Create key</Button></div>
    </Section>
  );
}
function NotificationsSettings() {
  return (
    <Section title="Notifications" description="Choose what to be notified about and how.">
      {["Processing completed","Report ready","Mentions","New evidence uploaded","Case status changes"].map((l) => (
        <div key={l} className="flex items-center justify-between rounded-md border border-border p-3">
          <span className="text-sm">{l}</span>
          <div className="flex gap-2 text-xs text-muted-foreground">In-app · Email</div>
        </div>
      ))}
    </Section>
  );
}
function StorageSettings() {
  return <Section title="Storage" description="318 GB used of 512 GB. Auto-archival active for evidence older than 3 years." />;
}
function Integrations() {
  return (
    <Section title="Integrations" description="Connect EVIDENCE OS to your identity, storage, and communications stack.">
      {["Okta SSO","Azure AD","S3-compatible cold storage","Slack alerts","Microsoft Teams"].map((n) => (
        <div key={n} className="flex items-center justify-between rounded-md border border-border p-3">
          <span className="text-sm">{n}</span>
          <Button size="sm" variant="outline">Configure</Button>
        </div>
      ))}
    </Section>
  );
}
function AuditLog() {
  return <Section title="Audit log" description="Immutable record of user and system actions. Available via API and CSV export." />;
}
function Appearance() {
  return <Section title="Appearance" description="EVIDENCE OS is optimized for dark environments. Light mode coming to future releases." />;
}
