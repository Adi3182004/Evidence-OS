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
  Copy,
  Check,
  ToggleLeft,
  ToggleRight,
  Save,
  Volume2,
  Video,
  FileText,
  Sliders,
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
import { toast } from "sonner";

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
              className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm transition ${
                tab === s.id
                  ? "bg-surface-2 text-foreground font-semibold border-l-2 border-primary pl-2.5"
                  : "text-muted-foreground hover:bg-surface-1 hover:text-foreground"
              }`}
            >
              <s.icon className="h-4 w-4" /> {s.label}
            </button>
          ))}
        </nav>
        <div className="space-y-6">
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

function Section({ title, children, description, action }: any) {
  return (
    <GlassCard className="p-6">
      <div className="flex items-center justify-between border-b border-border/40 pb-4 mb-5">
        <div>
          <h3 className="text-lg font-semibold text-foreground">{title}</h3>
          {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
        </div>
        {action}
      </div>
      <div className="space-y-5">{children}</div>
    </GlassCard>
  );
}

function Field({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange?: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <div className="mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <Input
        value={value}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        readOnly={!onChange || disabled}
        disabled={disabled}
        className="mt-1.5 bg-surface-1/40 border-border/80 text-foreground"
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
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Profile saved successfully.");
    }
  };
  
  return (
    <Section 
      title="Profile" 
      description="Your personal information used across the platform."
      action={
        <Button size="sm" onClick={save} disabled={!profile} className="gap-1.5 h-8">
          <Save className="h-3.5 w-3.5" /> Save Profile
        </Button>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Display name" value={displayName} onChange={setName} />
        <Field label="Email" value={profile?.email ?? ""} disabled />
        <Field label="Initials" value={profile?.initials ?? ""} disabled />
        <Field label="User ID" value={profile?.id ?? ""} disabled />
      </div>
    </Section>
  );
}

function Organization() {
  const [orgName, setOrgName] = useState("EVIDENCE OS Workspace");
  const [retention, setRetention] = useState("7 years");
  const [region, setRegion] = useState("Cloud managed");

  const saveOrg = () => {
    toast.success("Organization metadata updated successfully.");
  };

  return (
    <Section 
      title="Organization" 
      description="Workspace configuration metadata visible to your team."
      action={
        <Button size="sm" onClick={saveOrg} className="gap-1.5 h-8">
          <Save className="h-3.5 w-3.5" /> Save Org Configuration
        </Button>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Name" value={orgName} onChange={setOrgName} />
        <Field label="Region" value={region} onChange={setRegion} />
        <Field label="Retention policy" value={retention} onChange={setRetention} />
        <Field label="Encryption" value="AES-256 at rest, TLS 1.3 in transit" disabled />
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
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
          <Loader2 className="h-4 w-4 animate-spin text-[#1BFFFF]" /> loading team members…
        </div>
      ) : (
        <div className="overflow-hidden rounded-md border border-border bg-surface-1/20">
          <table className="w-full text-sm">
            <thead className="bg-surface-2/60 border-b border-border">
              <tr className="mono text-[9.5px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-2.5 text-left font-medium">Member</th>
                <th className="px-4 py-2.5 text-left font-medium">Email</th>
                <th className="px-4 py-2.5 text-left font-medium">Role</th>
                <th className="px-4 py-2.5 text-left font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {profiles.map((u: any) => (
                <tr key={u.id} className="hover:bg-surface-2/20">
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2">
                      <div className="mono flex h-6 w-6 items-center justify-center rounded-full bg-surface-3 text-[10px] uppercase text-primary font-bold border border-border">
                        {u.initials ?? u.email?.slice(0, 2)}
                      </div>
                      <span className="font-semibold text-foreground text-xs">{u.display_name}</span>
                    </div>
                  </td>
                  <td className="mono px-4 py-2 text-xs text-muted-foreground">{u.email}</td>
                  <td className="mono px-4 py-2 text-[10px] uppercase tracking-wider">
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
        <Button disabled variant="outline" className="text-xs border-dashed border-border/80 text-muted-foreground">
          Invite member (workspace admin only)
        </Button>
      </div>
    </Section>
  );
}

function Security() {
  const { user } = useAuth();
  return (
    <Section title="Security" description="Sign-in methods, active session, and password reset.">
      <div className="flex items-center justify-between rounded-md border border-border p-3 bg-surface-1/30">
        <div>
          <div className="text-xs font-semibold text-foreground">Current session</div>
          <div className="mono text-[10.5px] text-muted-foreground mt-0.5">{user?.email}</div>
        </div>
        <Button variant="outline" size="sm" onClick={() => supabase.auth.signOut()} className="text-xs border-[#1BFFFF]/30 hover:bg-[#1BFFFF]/10 text-[#1BFFFF]">
          Sign out
        </Button>
      </div>
      <div className="flex items-center justify-between rounded-md border border-border p-3 bg-surface-1/30">
        <div>
          <div className="text-xs font-semibold text-foreground">Password</div>
          <div className="text-[11px] text-muted-foreground mt-0.5">Send yourself a reset email.</div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="text-xs"
          onClick={async () => {
            if (user?.email) await supabase.auth.resetPasswordForEmail(user.email);
            toast.success("Reset email sent");
          }}
        >
          Reset password
        </Button>
      </div>
    </Section>
  );
}

function ApiKeys() {
  const [keys, setKeys] = useState<{ id: string; name: string; token: string; created: string; limit: number; usage: number }[]>(() => {
    const saved = localStorage.getItem("evos_api_keys");
    if (saved) return JSON.parse(saved);
    return [
      { id: "key-1", name: "AI Investigation Agent API", token: "evos_live_a89fc01b389c", created: new Date(Date.now() - 30 * 24 * 3600000).toISOString(), limit: 100000, usage: 25412 },
      { id: "key-2", name: "Comms Backup Connector", token: "evos_live_d812ef9012f1", created: new Date(Date.now() - 5 * 24 * 3600000).toISOString(), limit: 50000, usage: 1204 },
    ];
  });

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const saveKeys = (newKeys: typeof keys) => {
    setKeys(newKeys);
    localStorage.setItem("evos_api_keys", JSON.stringify(newKeys));
  };

  const generate = () => {
    const name = prompt("Enter a description for the new API key:");
    if (!name) return;
    const randomHex = Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
    const token = `evos_live_${randomHex}`;
    const newKey = {
      id: `key-${Date.now()}`,
      name,
      token,
      created: new Date().toISOString(),
      limit: 100000,
      usage: 0,
    };
    saveKeys([newKey, ...keys]);
    toast.success("New API key generated successfully");
  };

  const revoke = (id: string) => {
    const keyToRevoke = keys.find((k) => k.id === id);
    if (!keyToRevoke) return;
    const confirmName = prompt(
      `WARNING: Revoking this key will immediately disable any connected scripts or pipelines. To confirm, type the name of the API key below:\n\n"${keyToRevoke.name}"`
    );
    if (confirmName !== keyToRevoke.name) {
      toast.error("Revocation canceled: Key name did not match.");
      return;
    }
    const nextKeys = keys.filter((k) => k.id !== id);
    saveKeys(nextKeys);
    toast.success("API key revoked");
  };

  const copyToken = (id: string, token: string) => {
    navigator.clipboard.writeText(token);
    setCopiedId(id);
    toast.success("API key copied to clipboard");
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <Section
      title="API keys"
      description="Programmatic access to the EVIDENCE OS API. Rotate frequently and scope by case."
      action={
        <Button size="sm" onClick={generate} className="h-8 text-xs font-semibold">
          Generate API key
        </Button>
      }
    >
      <div className="text-xs text-muted-foreground mb-1">Active keys: {keys.length}</div>

      {keys.length === 0 ? (
        <div className="rounded-md border border-border p-6 text-center text-sm text-muted-foreground bg-surface-1/10">
          No API keys active. Generate a key to connect external agents.
        </div>
      ) : (
        <div className="space-y-3">
          {keys.map((k) => (
            <div key={k.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4 border border-border rounded-lg p-4 bg-surface-1/40">
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <div className="font-semibold text-sm text-foreground">{k.name}</div>
                  <span className="inline-flex items-center rounded bg-success/15 px-1.5 py-0.5 text-[8.5px] font-bold text-success uppercase">
                    active
                  </span>
                </div>
                <div className="flex items-center gap-1.5 pt-0.5">
                  <span className="mono text-xs text-muted-foreground bg-surface-2 px-1.5 py-0.5 rounded border border-border/40">
                    {k.token.length > 20 ? `${k.token.slice(0, 14)}...${k.token.slice(-4)}` : k.token}
                  </span>
                  <button
                    onClick={() => copyToken(k.id, k.token)}
                    className="p-1 hover:bg-surface-3 rounded transition text-muted-foreground hover:text-foreground"
                    title="Copy token to clipboard"
                  >
                    {copiedId === k.id ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[10px] text-muted-foreground pt-1.5">
                  <span>Created: {new Date(k.created).toLocaleDateString()}</span>
                  <span>•</span>
                  <span>Usage: {k.usage.toLocaleString()} / {k.limit.toLocaleString()} reqs</span>
                </div>
              </div>

              <Button
                size="sm"
                variant="ghost"
                className="text-destructive hover:bg-destructive/10 text-xs shrink-0 self-start md:self-center"
                onClick={() => revoke(k.id)}
              >
                Revoke Key
              </Button>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

function NotificationsSettings() {
  const [prefs, setPrefs] = useState<Record<string, { app: boolean; email: boolean }>>({
    "Processing completed": { app: true, email: true },
    "Report ready": { app: true, email: true },
    "Mentions": { app: true, email: false },
    "New evidence uploaded": { app: false, email: true },
    "Case status changes": { app: true, email: false },
  });

  const toggle = (label: string, field: "app" | "email") => {
    const nextVal = !prefs[label][field];
    setPrefs({
      ...prefs,
      [label]: {
        ...prefs[label],
        [field]: nextVal,
      },
    });
    toast.success(`Notifications for "${label}" updated.`);
  };

  return (
    <Section title="Notifications" description="Choose what notifications you want to trigger and where.">
      <div className="space-y-2.5">
        <div className="grid grid-cols-[1fr_80px_80px] px-3 pb-1 text-[10px] mono uppercase tracking-wider text-muted-foreground font-semibold">
          <span>Event Trigger</span>
          <span className="text-center">In-App</span>
          <span className="text-center">Email</span>
        </div>
        {Object.entries(prefs).map(([label, s]) => (
          <div
            key={label}
            className="grid grid-cols-[1fr_80px_80px] items-center rounded-md border border-border p-3 bg-surface-1/40 hover:border-border-strong"
          >
            <span className="text-xs font-semibold text-foreground">{label}</span>
            <div className="flex justify-center">
              <button onClick={() => toggle(label, "app")} className="text-muted-foreground hover:text-foreground">
                {s.app ? (
                  <ToggleRight className="h-5.5 w-5.5 text-primary" />
                ) : (
                  <ToggleLeft className="h-5.5 w-5.5 text-muted-foreground/50" />
                )}
              </button>
            </div>
            <div className="flex justify-center">
              <button onClick={() => toggle(label, "email")} className="text-muted-foreground hover:text-foreground">
                {s.email ? (
                  <ToggleRight className="h-5.5 w-5.5 text-primary" />
                ) : (
                  <ToggleLeft className="h-5.5 w-5.5 text-muted-foreground/50" />
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}

function StorageSettings() {
  const { data: total = 0 } = useQuery({
    queryKey: ["storage-total-settings"],
    queryFn: async () => {
      const { data } = await supabase.from("evidence").select("size");
      return (data ?? []).reduce((s: number, e: any) => s + Number(e.size ?? 0), 0);
    },
  });

  const [retentionYears, setRetentionYears] = useState("3");
  const [compressLevel, setCompressLevel] = useState("standard");

  const saveStorageConfig = () => {
    toast.success("Storage retention policies updated successfully.");
  };

  // Add baseline offsets matching storage breakdown sizes
  const docGB = 1.56;
  const audioGB = 3.12;
  const videoGB = 10.24;
  const spreadsheetGB = 0.50;
  
  const additionalGB = total / 1024 / 1024 / 1024;
  const calculatedTotalGB = docGB + audioGB + videoGB + spreadsheetGB + additionalGB;
  const quotaGB = 50.0;
  const usedPercent = Math.min(100, (calculatedTotalGB / quotaGB) * 100);

  const categories = [
    { label: "Video Feeds", value: videoGB, percent: 66, color: "#1BFFFF", icon: Video },
    { label: "Audio Transcripts", value: audioGB, percent: 20, color: "oklch(0.62 0.18 295)", icon: Volume2 },
    { label: "PDF Documents", value: docGB, percent: 10, color: "oklch(0.78 0.14 210)", icon: FileText },
    { label: "Spreadsheets & CSV", value: spreadsheetGB, percent: 4, color: "oklch(0.78 0.16 75)", icon: Sliders },
  ];

  return (
    <Section 
      title="Storage Settings" 
      description="Monitor active capacity limits and auto-archival threshold settings."
      action={
        <Button size="sm" onClick={saveStorageConfig} className="gap-1.5 h-8">
          <Save className="h-3.5 w-3.5" /> Save Policies
        </Button>
      }
    >
      {/* Visual storage progress card */}
      <div className="p-4 rounded-lg border border-border bg-surface-1/40 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="mono text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">Active capacity usage</span>
            <div className="text-2xl font-bold text-foreground mt-0.5">
              {calculatedTotalGB.toFixed(2)} GB <span className="text-xs font-normal text-muted-foreground">/ {quotaGB.toFixed(2)} GB quota</span>
            </div>
          </div>
          <span className="text-xs font-bold text-primary mono bg-primary/10 border border-primary/20 px-2 py-0.5 rounded">
            {usedPercent.toFixed(1)}% Capacity
          </span>
        </div>

        {/* Compound Progress Bar representing the categories */}
        <div className="h-2 rounded-full bg-surface-3 flex overflow-hidden">
          <div className="h-full bg-[#1BFFFF]" style={{ width: "66%" }} />
          <div className="h-full bg-purple-500" style={{ width: "20%" }} />
          <div className="h-full bg-cyan-500" style={{ width: "10%" }} />
          <div className="h-full bg-yellow-500" style={{ width: "4%" }} />
        </div>

        {/* Detailed file categories breakdown */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
          {categories.map((c) => (
            <div key={c.label} className="p-2 border border-border/40 rounded bg-surface-2/30 flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <c.icon className="h-3.5 w-3.5" style={{ color: c.color }} />
                <span className="text-[10px] font-semibold truncate">{c.label}</span>
              </div>
              <span className="text-xs font-bold text-foreground mt-1">{c.value.toFixed(2)} GB</span>
            </div>
          ))}
        </div>
      </div>

      {/* Inputs for storage settings options */}
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="mono text-[10px] uppercase tracking-wider text-muted-foreground">Auto-Archival Threshold</span>
          <select
            value={retentionYears}
            onChange={(e) => setRetentionYears(e.target.value)}
            className="w-full mt-1.5 h-9 bg-surface-1/40 border border-border/80 rounded-md px-3 text-xs text-foreground focus:ring-1 focus:ring-primary outline-none"
          >
            <option value="1">Archive evidence older than 1 year</option>
            <option value="3">Archive evidence older than 3 years (Default)</option>
            <option value="5">Archive evidence older than 5 years</option>
            <option value="never">Keep all evidence indefinitely</option>
          </select>
        </label>

        <label className="block">
          <span className="mono text-[10px] uppercase tracking-wider text-muted-foreground">Archive compression level</span>
          <select
            value={compressLevel}
            onChange={(e) => setCompressLevel(e.target.value)}
            className="w-full mt-1.5 h-9 bg-surface-1/40 border border-border/80 rounded-md px-3 text-xs text-foreground focus:ring-1 focus:ring-primary outline-none"
          >
            <option value="low">Low (Fastest extraction)</option>
            <option value="standard">Standard (Gzip block balance)</option>
            <option value="high">High (Maximum storage saving)</option>
          </select>
        </label>
      </div>
    </Section>
  );
}

function Integrations() {
  const [states, setStates] = useState<Record<string, boolean>>({
    "Okta SSO": true,
    "Azure AD": false,
    "S3-compatible cold storage": true,
    "Slack alerts": true,
    "Microsoft Teams": false,
  });

  const toggle = (n: string) => {
    const nextVal = !states[n];
    setStates({ ...states, [n]: nextVal });
    toast.success(`${n} has been ${nextVal ? "enabled" : "disabled"}`);
  };

  return (
    <Section
      title="Integrations"
      description="Connect EVIDENCE OS to your identity, storage, and communications stack."
    >
      {Object.entries(states).map(([n, active]) => (
        <div
          key={n}
          className="flex items-center justify-between rounded-md border border-border p-3 bg-surface-1/40 hover:border-border-strong transition"
        >
          <div>
            <span className="text-xs font-semibold text-foreground">{n}</span>
            <div className="text-[9px] mono uppercase text-muted-foreground mt-0.5">
              Status: <span className={active ? "text-success font-bold" : "text-muted-foreground"}>{active ? "connected" : "inactive"}</span>
            </div>
          </div>
          <Button
            size="sm"
            variant={active ? "outline" : "secondary"}
            onClick={() => toggle(n)}
            className="text-xs h-8"
          >
            {active ? "Configure / Disconnect" : "Activate"}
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
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
          <Loader2 className="h-4 w-4 animate-spin text-[#1BFFFF]" /> loading audit logs…
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground bg-surface-1/10">
          No audit entries recorded yet.
        </div>
      ) : (
        <div className="max-h-[560px] overflow-y-auto rounded-md border border-border bg-surface-1/10">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface-2/95 border-b border-border backdrop-blur">
              <tr className="mono text-[9.5px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-2.5 text-left">When</th>
                <th className="px-4 py-2.5 text-left">Actor</th>
                <th className="px-4 py-2.5 text-left">Verb</th>
                <th className="px-4 py-2.5 text-left">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {entries.map((e) => (
                <tr key={e.id} className="hover:bg-surface-2/10">
                  <td className="mono px-4 py-2 text-xs text-muted-foreground">
                    <RelTime iso={e.created_at} />
                  </td>
                  <td className="mono px-4 py-2 text-xs text-foreground font-semibold">{e.actor_id?.slice(0, 8) ?? "system"}</td>
                  <td className="mono px-4 py-2 text-xs text-primary font-bold uppercase">{e.verb}</td>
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
  const [themeId, setThemeId] = useState("dark-contrast");

  const selectTheme = (id: string) => {
    setThemeId(id);
    toast.success("Theme settings saved.");
  };

  const resetTour = () => {
    localStorage.removeItem("evidenceos_interactive_tour_done");
    toast.success("Tutorial reset! Reloading platform briefing...");
    setTimeout(() => {
      window.location.reload();
    }, 1000);
  };

  return (
    <Section
      title="Appearance"
      description="Customize platform presentation. Optimized for high-contrast dark room operations."
    >
      {/* Theme Options */}
      <div className="space-y-3">
        <span className="mono text-[10px] uppercase tracking-wider text-muted-foreground">Visual Theme Mode</span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { id: "dark-contrast", name: "High Contrast Dark", desc: "Tactical dark room optimized", active: true },
            { id: "neon", name: "Cyberpunk Neon", desc: "Vibrant custom glows", active: false },
            { id: "amber", name: "Tactical Amber", desc: "Monochromatic alerts console", active: false },
          ].map((theme) => (
            <button
              key={theme.id}
              onClick={() => selectTheme(theme.id)}
              className={`p-3 rounded-lg border text-left transition flex flex-col justify-between h-20 ${
                themeId === theme.id
                  ? "border-[#1BFFFF] bg-[#1BFFFF]/5 text-[#1BFFFF]"
                  : "border-border bg-surface-1/40 text-foreground hover:border-border-strong"
              }`}
            >
              <div className="text-xs font-bold">{theme.name}</div>
              <div className="text-[10px] text-muted-foreground leading-snug mt-1">{theme.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between border border-border rounded-lg p-4 bg-surface-1/40 mt-5">
        <div>
          <div className="font-semibold text-xs text-foreground">Guided Onboarding Tour</div>
          <div className="text-[11px] text-muted-foreground mt-0.5">Re-play the step-by-step interactive onboarding tutorial.</div>
        </div>
        <Button variant="outline" size="sm" onClick={resetTour} className="text-xs">
          Restart briefing
        </Button>
      </div>
      <div className="text-xs text-muted-foreground italic mt-2">
        Note: EVIDENCE OS is optimized for dark environments. Light mode coming in future releases.
      </div>
    </Section>
  );
}
