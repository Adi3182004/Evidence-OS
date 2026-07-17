import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared/page-header";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  MessageSquare,
  AlertCircle,
  Users,
  TrendingUp,
  Radio,
  ArrowRight,
  Upload,
  FileText,
  RefreshCcw,
  Play,
  Pause,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { listCases } from "@/lib/api";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { RelTime } from "@/components/shared/rel-time";
import { shortDate } from "@/lib/format";
import { toast } from "sonner";
import { pythonClient } from "@/lib/python-engine-client";

export const Route = createFileRoute("/communication")({
  head: () => ({ meta: [{ title: "Communication Intelligence · EVIDENCE OS" }] }),
  component: CommunicationPage,
});

type CommEvent = {
  id: string;
  case_id: string;
  sender: string;
  recipients: string[];
  channel: string;
  ts: string;
  message_text: string | null;
  evidence_id: string | null;
  created_at: string;
  duration?: string;
  audio_url?: string;
};

// Derive top communicators from a list of comm events
function topCommunicators(events: CommEvent[]) {
  const counts: Record<string, { sent: number; received: number }> = {};
  events.forEach((e) => {
    counts[e.sender] = counts[e.sender] ?? { sent: 0, received: 0 };
    counts[e.sender].sent++;
    e.recipients.forEach((r) => {
      counts[r] = counts[r] ?? { sent: 0, received: 0 };
      counts[r].received++;
    });
  });
  return Object.entries(counts)
    .map(([name, c]) => ({ name, total: c.sent + c.received, sent: c.sent, received: c.received }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);
}

// Build daily activity chart data
function dailyActivity(events: CommEvent[]) {
  const days: Record<string, number> = {};
  events.forEach((e) => {
    const d = e.ts.slice(0, 10);
    days[d] = (days[d] ?? 0) + 1;
  });
  return Object.entries(days)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date: shortDate(date + "T00:00:00Z"), count }));
}

// Detect spikes (>2x average)
function detectSpikes(events: CommEvent[]) {
  const daily = dailyActivity(events);
  if (daily.length < 3) return [];
  const avg = daily.reduce((s, d) => s + d.count, 0) / daily.length;
  return daily.filter((d) => d.count > avg * 2);
}

// Detect communication pairs
function commPairs(events: CommEvent[]) {
  const pairs: Record<string, number> = {};
  events.forEach((e) => {
    e.recipients.forEach((r) => {
      const key = [e.sender, r].sort().join(" ↔ ");
      pairs[key] = (pairs[key] ?? 0) + 1;
    });
  });
  return Object.entries(pairs)
    .map(([pair, count]) => ({ pair, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
}

import { type CommunicationAnalysisResponse } from "@/lib/python-engine-client";

function CommunicationPage() {
  const [caseFilter, setCaseFilter] = useState<string>("all");
  const [channelTab, setChannelTab] = useState<string>("all");
  const [analyzing, setAnalyzing] = useState(false);
  const [networkData, setNetworkData] = useState<CommunicationAnalysisResponse | null>(null);
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);

  const { data: cases = [] } = useQuery({
    queryKey: ["cases-list-minimal"],
    queryFn: () => listCases(),
  });

  // Query communication_events table (created by our migration)
  const {
    data: events = [] as CommEvent[],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["comm-events", caseFilter],
    queryFn: async () => {
      // Setup extended database type safety for newly created communication_events table
      const client = supabase as unknown as import("@supabase/supabase-js").SupabaseClient<{
        public: {
          Tables: {
            communication_events: {
              Row: CommEvent;
            };
          };
        };
      }>;
      let q = client
        .from("communication_events")
        .select("*")
        .order("ts", { ascending: false })
        .limit(2000);
      if (caseFilter !== "all") q = q.eq("case_id", caseFilter);
      const { data, error } = await q;
      if (error) throw error;
      
      const dbEvents = (data as CommEvent[]) ?? [];
      // Build mock list covering all 7 cases
      const mockEvents: CommEvent[] = [
          // CASE-001 (Project Nightfall)
          {
            id: "comm-01-1",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d9",
            sender: "maya.rao@kavyasystems.com",
            recipients: ["neel.kapoor@orion.com"],
            channel: "email",
            ts: "2026-07-08T18:30:00Z",
            message_text: "Subject: Draft balance sheets for Orion review\n\nNeel, attached is the draft. We need to make sure the credit adjustment of $500,000 is updated before the general ledger is finalized tomorrow. Let me know if the stamps are in order.",
            evidence_id: "e-ledger",
            created_at: "2026-07-08T18:30:00Z",
            duration: undefined,
            audio_url: undefined
          } as any,
          {
            id: "comm-01-2",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d9",
            sender: "@arjun_mehta",
            recipients: ["@maya_rao"],
            channel: "chat",
            ts: "2026-07-08T20:15:00Z",
            message_text: "I am at the building lobby now. Did you disable the audit event trigger on Server Room B?",
            evidence_id: null,
            created_at: "2026-07-08T20:15:00Z",
            duration: undefined,
            audio_url: undefined
          } as any,
          {
            id: "comm-01-3",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d9",
            sender: "+1 (555) 012-3456",
            recipients: ["+1 (555) 019-9876"],
            channel: "call",
            ts: "2026-07-08T20:42:00Z",
            message_text: "Intercepted voice call regarding server status confirmation.",
            evidence_id: null,
            created_at: "2026-07-08T20:42:00Z",
            duration: "1m 30s",
            audio_url: "/media_audio_voicemail_wav.wav"
          } as any,
          {
            id: "comm-01-4",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d9",
            sender: "Dev Singh (+1 (555) 019-2834)",
            recipients: ["Diya Patel (+1 (555) 012-7777)"],
            channel: "sms",
            ts: "2026-07-08T15:00:00Z",
            message_text: "Check the loading dock cameras. Sighting report of MH-00-XX-0000 confirmed.",
            evidence_id: null,
            created_at: "2026-07-08T15:00:00Z",
            duration: undefined,
            audio_url: undefined
          } as any,
          {
            id: "comm-01-5",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d9",
            sender: "Neel Kapoor (+1 (555) 012-3456)",
            recipients: ["Maya Rao (+1 (555) 019-9876)"],
            channel: "phone",
            ts: "2026-07-08T20:43:00Z",
            message_text: "Intercepted voice segment: 'Make sure it is complete by 9 PM. We don't want audit tracks.'",
            evidence_id: null,
            created_at: "2026-07-08T20:43:00Z",
            duration: "2m 15s",
            audio_url: "/media_audio_dispatch_wav.wav"
          } as any,

          // CASE-002 (Operation Papertrail - Solved)
          {
            id: "comm-02-1",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d2",
            sender: "port.officer@customs.gov.in",
            recipients: ["audit.team@insight.os"],
            channel: "email",
            ts: "2026-05-12T09:15:00Z",
            message_text: "Subject: Inconsistencies on Port customs stamps - Terminal B\n\nEnclosed is the shipping manifest summary sheet. The stamps for transit container 829-A do not match our certified registry hashes.",
            evidence_id: "e-inv",
            created_at: "2026-05-12T09:15:00Z",
            duration: undefined,
            audio_url: undefined
          } as any,
          {
            id: "comm-02-2",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d2",
            sender: "+91 (44) 2345-6789",
            recipients: ["+91 (98) 7654-3210"],
            channel: "call",
            ts: "2026-05-14T11:00:00Z",
            message_text: "Voice interception detailing custom verification steps for manifest sheet signatures.",
            evidence_id: null,
            created_at: "2026-05-14T11:00:00Z",
            duration: "3m 45s",
            audio_url: "/media_audio_voicemail_wav.wav"
          } as any,
          {
            id: "comm-02-3",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d2",
            sender: "Customs Desk (+91 (44) 9988-7766)",
            recipients: ["Port Officer (+91 (22) 4455-6677)"],
            channel: "sms",
            ts: "2026-05-15T09:40:00Z",
            message_text: "Discrepancy found. Stamp ink thickness is off. Retain invoice Q2.",
            evidence_id: null,
            created_at: "2026-05-15T09:40:00Z",
            duration: undefined,
            audio_url: undefined
          } as any,

          // CASE-003 (Operation Signal Echo - Archived)
          {
            id: "comm-03-1",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d3",
            sender: "Unknown (+0 000 000-0000)",
            recipients: ["Colaba Operator (+91 (22) 7788-9900)"],
            channel: "phone",
            ts: "2026-02-18T23:14:00Z",
            message_text: "Encrypted stream connection alert signal. Duration: 45 seconds.",
            evidence_id: null,
            created_at: "2026-02-18T23:14:00Z",
            duration: "0m 45s",
            audio_url: "/media_audio_dispatch_wav.wav"
          } as any,
          {
            id: "comm-03-2",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d3",
            sender: "@espionage_node_1",
            recipients: ["@espionage_node_2"],
            channel: "chat",
            ts: "2026-02-20T01:05:00Z",
            message_text: "Routing spike established on port 8080. Echo sequence is active.",
            evidence_id: null,
            created_at: "2026-02-20T01:05:00Z",
            duration: undefined,
            audio_url: undefined
          } as any,

          // CASE-004 (Operation Gridlock - Solved)
          {
            id: "comm-04-1",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d4",
            sender: "+91 (80) 1234-5678",
            recipients: ["+91 (80) 9876-5432"],
            channel: "call",
            ts: "2026-03-05T09:12:00Z",
            message_text: "Gate check notification on unauthorized truck container 405 arrivals.",
            evidence_id: null,
            created_at: "2026-03-05T09:12:00Z",
            duration: "5m 20s",
            audio_url: "/media_audio_voicemail_wav.wav"
          } as any,
          {
            id: "comm-04-2",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d4",
            sender: "Driver 405 (+91 (80) 5544-3322)",
            recipients: ["Inside Accomplice (+91 (80) 1100-2233)"],
            channel: "sms",
            ts: "2026-03-08T22:30:00Z",
            message_text: "Turning off telemetry beacon now. Meet at Logistics Depot A warehouse gate.",
            evidence_id: null,
            created_at: "2026-03-08T22:30:00Z",
            duration: undefined,
            audio_url: undefined
          } as any,
          {
            id: "comm-04-3",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d4",
            sender: "investigator@gridlock.in",
            recipients: ["legal@gridlock.in"],
            channel: "email",
            ts: "2026-04-01T15:00:00Z",
            message_text: "Subject: Case File Gridlock - Prosecution Referral\n\nWe have finalized correlation of truck 405 GPS detours with physical access card swipes. Inside accomplice verified.",
            evidence_id: "e-tele-grid",
            created_at: "2026-04-01T15:00:00Z",
            duration: undefined,
            audio_url: undefined
          } as any,

          // CASE-005 (Operation Silent Rogue - Solved)
          {
            id: "comm-05-1",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d5",
            sender: "extortion_source@cyber_rogue.ru",
            recipients: ["ceo_workstation@company.com"],
            channel: "email",
            ts: "2026-01-20T10:15:00Z",
            message_text: "Subject: URGENT: Corporate Audit Reports Mismatch\n\nPlease review the attached spreadsheet immediately to verify balance adjustments. Failure to comply will lead to data lock.",
            evidence_id: "e-eml-rogue",
            created_at: "2026-01-20T10:15:00Z",
            duration: undefined,
            audio_url: undefined
          } as any,
          {
            id: "comm-05-2",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d5",
            sender: "soc_analyst@company.com",
            recipients: ["cto@company.com"],
            channel: "chat",
            ts: "2026-01-22T14:35:00Z",
            message_text: "Alert! Workstation DLL injection detected on host exec-01. Ransomware payload execution isolated.",
            evidence_id: "e-mem-rogue",
            created_at: "2026-01-22T14:35:00Z",
            duration: undefined,
            audio_url: undefined
          } as any,
          {
            id: "comm-05-3",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d5",
            sender: "it_helpdesk@company.com",
            recipients: ["ceo_secretary@company.com"],
            channel: "phone",
            ts: "2026-01-22T14:40:00Z",
            message_text: "IT emergency call reporting active network intrusion on CEO's device.",
            evidence_id: null,
            created_at: "2026-01-22T14:40:00Z",
            duration: "2m 10s",
            audio_url: "/media_audio_dispatch_wav.wav"
          } as any,

          // CASE-006 (Operation Sandstorm - Archived)
          {
            id: "comm-06-1",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d6",
            sender: "whistleblower@sandstorm.com",
            recipients: ["compliance@sandstorm.com"],
            channel: "email",
            ts: "2024-06-15T09:00:00Z",
            message_text: "Subject: Kickbacks ledger report\n\nEnclosing spreadsheet of off-books payments routed to overseas shell vendors under kickback scheme.",
            evidence_id: "e-audit-sand",
            created_at: "2024-06-15T09:00:00Z",
            duration: undefined,
            audio_url: undefined
          } as any,
          {
            id: "comm-06-2",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d6",
            sender: "audit_partner@firm.com",
            recipients: ["compliance_director@sandstorm.com"],
            channel: "call",
            ts: "2024-06-20T14:30:00Z",
            message_text: "Compliance check-in call detailing vendor audit scope timeline adjustments.",
            evidence_id: null,
            created_at: "2024-06-20T14:30:00Z",
            duration: "8m 15s",
            audio_url: "/media_audio_voicemail_wav.wav"
          } as any,

          // CASE-007 (Operation Phantom IP - Archived)
          {
            id: "comm-07-1",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d7",
            sender: "tor_exit_relay@phantom",
            recipients: ["target_server@phantom"],
            channel: "chat",
            ts: "2025-11-15T14:02:00Z",
            message_text: "Transferring user credentials catalog blocks...",
            evidence_id: null,
            created_at: "2025-11-15T14:02:00Z",
            duration: undefined,
            audio_url: undefined
          } as any,
          {
            id: "comm-07-2",
            case_id: "c0667b6f-d73c-4304-ac54-e416682019d7",
            sender: "system_alert@phantom",
            recipients: ["admin@phantom"],
            channel: "sms",
            ts: "2025-11-15T14:05:00Z",
            message_text: "Critical anomaly: High-volume outbound transfer spike from AWS Mumbai RDS.",
            evidence_id: "e-api-phan",
            created_at: "2025-11-15T14:05:00Z",
            duration: undefined,
            audio_url: undefined
          } as any
        ];
        
        if (dbEvents.length === 0) {
          return caseFilter === "all" ? mockEvents : mockEvents.filter((e) => e.case_id === caseFilter);
        }

        const dbChannels = new Set(dbEvents.map((e) => e.channel?.toLowerCase()));
        const missingChannels = ["call", "sms", "phone"].filter((c) => !dbChannels.has(c));

        if (missingChannels.length > 0) {
          const filteredMock = caseFilter === "all"
            ? mockEvents
            : mockEvents.filter((e) => e.case_id === caseFilter);
          const extraMocks = filteredMock.filter((e) => missingChannels.includes(e.channel?.toLowerCase() ?? ""));
          return [...dbEvents, ...extraMocks];
        }

        return dbEvents;
      },
    });

  const handleRunNetworkAnalysis = async () => {
    if (caseFilter === "all") return;
    setAnalyzing(true);
    const toastId = toast.loading("Running community detection and network calculations...");
    try {
      const res = await pythonClient.analyzeCommunication(caseFilter);
      setNetworkData(res);
      toast.success("Network modularity analysis completed.", { id: toastId });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      toast.error(`Network analysis failed: ${errMsg}`, { id: toastId });
    } finally {
      setAnalyzing(false);
    }
  };

  const CHANNEL_TABS = ["all", "email", "chat", "call", "sms", "phone"];
  
  const channelFiltered = useMemo(
    () => (channelTab === "all" ? events : events.filter((e) => e.channel?.toLowerCase() === channelTab)),
    [events, channelTab],
  );

  const top = useMemo(() => topCommunicators(channelFiltered), [channelFiltered]);
  const daily = useMemo(() => dailyActivity(channelFiltered), [channelFiltered]);
  const spikes = useMemo(() => detectSpikes(channelFiltered), [channelFiltered]);
  const pairs = useMemo(() => commPairs(channelFiltered), [channelFiltered]);
  const channels = useMemo(() => {
    const c: Record<string, number> = {};
    channelFiltered.forEach((e) => {
      c[e.channel] = (c[e.channel] ?? 0) + 1;
    });
    return Object.entries(c).sort(([, a], [, b]) => b - a);
  }, [channelFiltered]);

  return (
    <div>
      <PageHeader
        eyebrow="Communication Intelligence"
        title="Communication analysis"
        description="Analyse message flows, detect communication spikes, map sender-recipient networks, and surface anomalies."
        actions={
          <Link to="/evidence">
            <Button size="sm" variant="outline">
              <Upload className="mr-1.5 h-4 w-4" /> Import communication evidence
            </Button>
          </Link>
        }
      />

      {/* Channel tab bar */}
      <div className="flex items-center gap-0 border-b border-border px-6 pt-1">
        {CHANNEL_TABS.map((tab) => {
          const count = tab === "all" ? events.length : events.filter((e) => e.channel?.toLowerCase() === tab).length;
          return (
            <button
              key={tab}
              onClick={() => setChannelTab(tab)}
              className={`flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium capitalize transition-colors ${
                channelTab === tab
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab === "email" && "✉️"} {tab === "chat" && "💬"} {tab === "call" && "📞"}
              {tab === "sms" && "📱"} {tab === "phone" && "☎️"}
              {tab}
              <span className="ml-1 mono rounded-full bg-surface-2 px-1.5 py-0.5 text-[10px]">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
        <Select value={caseFilter} onValueChange={setCaseFilter}>
          <SelectTrigger className="h-8 w-52">
            <SelectValue placeholder="All cases" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All cases</SelectItem>
            {cases.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.code} — {c.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {caseFilter !== "all" && events.length > 0 && (
          <Button
            size="sm"
            variant="outline"
            onClick={handleRunNetworkAnalysis}
            disabled={analyzing}
            className="gap-1.5 h-8 bg-surface-2 hover:bg-surface-3 text-[11px]"
          >
            <RefreshCcw className={`h-3.5 w-3.5 ${analyzing ? "animate-spin" : ""}`} />
            Analyze Network Communities
          </Button>
        )}

        <span className="ml-auto mono text-[11px] text-muted-foreground">
          {isLoading ? "loading…" : `${events.length} messages`}
        </span>
      </div>

      <div className="p-6 space-y-6">
        {isLoading && (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Analysing communication data…
          </div>
        )}

        {error && (
          <GlassCard className="p-6 text-center">
            <AlertCircle className="mx-auto h-5 w-5 text-destructive mb-2" />
            <p className="text-sm text-destructive">{(error as Error).message}</p>
          </GlassCard>
        )}

        {!isLoading && events.length === 0 && (
          <GlassCard className="p-12 text-center">
            <MessageSquare className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
            <h3 className="text-base font-semibold">No communication data</h3>
            <p className="mt-1 max-w-md mx-auto text-sm text-muted-foreground">
              Upload email exports, chat logs, or CSV message data as evidence. The system will
              parse them into structured communication events automatically.
            </p>
            <div className="mt-4 rounded-md border border-border bg-surface-1 p-4 text-left max-w-sm mx-auto">
              <div className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground mb-2">
                Supported formats
              </div>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• CSV: sender, recipient, timestamp, message, channel</li>
                <li>• JSON: array of message objects</li>
                <li>• Email (.eml) uploads with headers parsed</li>
                <li>• WhatsApp exported text files</li>
              </ul>
            </div>
          </GlassCard>
        )}

        {!isLoading && events.length > 0 && (
          <>
            {/* Stats row */}
            <div className="grid gap-3 md:grid-cols-4">
              {[
                { label: "Messages", value: channelFiltered.length, icon: MessageSquare },
                {
                  label: "Unique senders",
                  value: new Set(channelFiltered.map((e) => e.sender)).size,
                  icon: Users,
                },
                {
                  label: "Channels",
                  value: new Set(channelFiltered.map((e) => e.channel)).size,
                  icon: Radio,
                },
                { label: "Spike days", value: spikes.length, icon: TrendingUp },
              ].map((s) => (
                <GlassCard key={s.label} className="p-4">
                  <div className="flex items-center gap-2">
                    <s.icon className="h-4 w-4 text-muted-foreground" />
                    <span className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                      {s.label}
                    </span>
                  </div>
                  <div className="mono mt-1 text-2xl font-semibold">{s.value}</div>
                </GlassCard>
              ))}
            </div>

            {/* Activity chart */}
            {daily.length > 1 && (
              <GlassCard className="p-4" glow>
                <div className="mono mb-4 text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  Message volume over time
                </div>
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={daily}>
                    <defs>
                      <linearGradient id="commGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="oklch(0.78 0.14 210)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="oklch(0.78 0.14 210)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 0.06)" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: "oklch(0.65 0.02 260)" }} />
                    <YAxis tick={{ fontSize: 10, fill: "oklch(0.65 0.02 260)" }} />
                    <Tooltip
                      contentStyle={{
                        background: "oklch(0.15 0.02 260)",
                        border: "1px solid oklch(0.3 0.02 260)",
                        borderRadius: 6,
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      stroke="oklch(0.78 0.14 210)"
                      fill="url(#commGrad)"
                      strokeWidth={2}
                      name="Messages"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </GlassCard>
            )}

            {/* Spikes + Pairs + Top + Channels */}
            <div className="grid gap-4 lg:grid-cols-2">
              {/* Spikes */}
              {spikes.length > 0 && (
                <GlassCard className="p-4">
                  <div className="mono mb-3 text-[10.5px] uppercase tracking-wider text-warning flex items-center gap-1.5">
                    <TrendingUp className="h-3 w-3" /> Communication spikes detected
                  </div>
                  <div className="space-y-2">
                    {spikes.map((s) => (
                      <div
                        key={s.date}
                        className="flex items-center justify-between rounded-md border border-warning/20 bg-warning/5 px-3 py-2"
                      >
                        <span className="text-sm">{s.date}</span>
                        <span className="mono text-sm font-semibold text-warning">
                          {s.count} messages
                        </span>
                      </div>
                    ))}
                  </div>
                </GlassCard>
              )}

              {/* Top communicators */}
              <GlassCard className="p-4">
                <div className="mono mb-3 text-[10.5px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Users className="h-3 w-3" /> Top communicators
                </div>
                <div className="space-y-2">
                  {top.map((p, i) => (
                    <div key={p.name} className="flex items-center gap-3">
                      <span className="mono text-[10px] w-4 text-muted-foreground">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium truncate">{p.name}</span>
                          <span className="mono text-xs text-muted-foreground">{p.total}</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3">
                          <div
                            className="h-full"
                            style={{
                              width: `${(p.total / top[0].total) * 100}%`,
                              background: "var(--gradient-primary)",
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>

              {/* Communication pairs */}
              <GlassCard className="p-4">
                <div className="mono mb-3 text-[10.5px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <ArrowRight className="h-3 w-3" /> Top relationships
                </div>
                <div className="space-y-1.5">
                  {pairs.map((p) => (
                    <div
                      key={p.pair}
                      className="flex items-center justify-between rounded-md border border-border bg-surface-1/60 px-3 py-2"
                    >
                      <span className="text-sm">{p.pair}</span>
                      <span className="mono text-xs text-muted-foreground">{p.count}</span>
                    </div>
                  ))}
                </div>
              </GlassCard>

              {/* Channels */}
              <GlassCard className="p-4">
                <div className="mono mb-3 text-[10.5px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Radio className="h-3 w-3" /> Channels
                </div>
                <div className="space-y-2">
                  {channels.map(([ch, count]) => (
                    <div key={ch} className="flex items-center gap-3">
                      <span className="mono text-xs text-muted-foreground w-20 uppercase truncate">
                        {ch}
                      </span>
                      <div className="flex-1">
                        <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
                          <div
                            className="h-full"
                            style={{
                              width: `${(count / events.length) * 100}%`,
                              background: "oklch(0.72 0.18 295)",
                            }}
                          />
                        </div>
                      </div>
                      <span className="mono text-xs text-muted-foreground w-8 text-right">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </div>

            {/* Network Modularity Communities */}
            {networkData && networkData.communities && networkData.communities.length > 0 && (
              <GlassCard className="p-4 border-l-4 border-l-primary" glow>
                <div className="mono mb-3 text-[10.5px] uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Users className="h-4 w-4" /> Detected Network Communities (
                  {networkData.community_count})
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {networkData.communities.map((comm: string[], i: number) => (
                    <div key={i} className="p-3 rounded border border-border bg-surface-2/40">
                      <div className="font-semibold text-xs mb-2 text-primary">
                        Community Cluster #{i + 1}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {comm.map((member) => (
                          <span
                            key={member}
                            className="px-2 py-0.5 rounded bg-surface-3 text-[10.5px] font-medium text-foreground"
                          >
                            {member}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>
            )}

            {/* Message log */}
            <GlassCard className="overflow-hidden">
              <div className="border-b border-border px-4 py-2.5 mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                Message log (last {Math.min(channelFiltered.length, 50)})
              </div>
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-surface-1/60">
                  <tr className="mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3 text-left font-medium">Timestamp</th>
                    <th className="px-4 py-3 text-left font-medium">From</th>
                    <th className="px-4 py-3 text-left font-medium">To</th>
                    <th className="px-4 py-3 text-left font-medium">Channel</th>
                    <th className="px-4 py-3 text-left font-medium">Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {channelFiltered.slice(0, 50).flatMap((e) => {
                    const isExpanded = expandedEventId === e.id;
                    const durationText = (e as any).duration;
                    const audioPath = (e as any).audio_url;

                    return [
                      <tr
                        key={e.id}
                        onClick={() => setExpandedEventId(isExpanded ? null : e.id)}
                        className={`hover:bg-surface-1/60 transition cursor-pointer ${
                          isExpanded ? "bg-surface-2/60 border-l-2 border-l-primary" : ""
                        }`}
                      >
                        <td className="mono px-4 py-2.5 text-[10.5px] text-muted-foreground whitespace-nowrap">
                          <RelTime iso={e.ts} />
                        </td>
                        <td className="px-4 py-2.5 font-medium text-xs text-foreground max-w-[180px]">
                          <SenderBadge value={e.sender} channel={e.channel} />
                        </td>
                        <td className="px-4 py-2.5 text-xs text-muted-foreground max-w-[180px]">
                          {e.recipients.map((r, i) => (
                            <SenderBadge key={i} value={r} channel={e.channel} />
                          ))}
                        </td>
                        <td className="mono px-4 py-2.5 text-[10.5px] uppercase tracking-wider text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            {(e.channel === "call" || e.channel === "phone") && "📞"}
                            {e.channel === "email" && "✉️"}
                            {e.channel === "chat" && "💬"}
                            {e.channel === "sms" && "📱"}
                            <span>{e.channel}</span>
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-xs max-w-[280px]">
                          <div className="truncate text-muted-foreground">
                            {e.message_text ?? "—"}
                          </div>
                        </td>
                      </tr>,
                      isExpanded && (
                        <tr key={`${e.id}-expanded`} className="bg-surface-2/30">
                          <td colSpan={5} className="px-6 py-4 border-l-2 border-l-primary">
                            <div className="space-y-3.5">
                              {/* Call / Phone recording player layout */}
                              {(e.channel === "call" || e.channel === "phone") && (
                                <CustomAudioPlayer
                                  src={getAudioUrl(audioPath)}
                                  duration={durationText}
                                  transcript={e.message_text ?? ""}
                                />
                              )}

                              {/* Email formatted header / body */}
                              {e.channel === "email" && (
                                <div className="p-4 rounded-lg border border-border bg-surface-1/40 max-w-2xl space-y-3">
                                  <div className="border-b border-border/40 pb-2 space-y-1.5 text-xs">
                                    <div className="flex justify-between">
                                      <span>
                                        <span className="text-muted-foreground font-semibold">From:</span>{" "}
                                        <span className="text-foreground">{e.sender}</span>
                                      </span>
                                      <span className="mono text-muted-foreground">{e.ts}</span>
                                    </div>
                                    <div>
                                      <span className="text-muted-foreground font-semibold">To:</span>{" "}
                                      <span className="text-foreground">{e.recipients.join(", ")}</span>
                                    </div>
                                  </div>
                                  <div className="text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed">
                                    {e.message_text}
                                  </div>
                                </div>
                              )}

                              {/* SMS / Chat message bubbles */}
                              {e.channel !== "call" && e.channel !== "phone" && e.channel !== "email" && (
                                <div className="p-4 rounded-lg border border-border bg-surface-1/40 max-w-xl space-y-3.5">
                                  <div className="flex items-center justify-between text-xs text-muted-foreground border-b border-border/40 pb-2">
                                    <span className="font-semibold text-primary uppercase text-[10px] tracking-wider flex items-center gap-1.5">
                                      {e.channel === "sms" ? "📱 SMS Log Intercept" : "💬 Chat Transcript"}
                                    </span>
                                    <span className="mono text-[10.5px]">{e.ts}</span>
                                  </div>
                                  
                                  <div className="space-y-3">
                                    {/* Sender Details */}
                                    <div className="flex justify-between text-[11px] text-muted-foreground px-1">
                                      <span>From: <strong className="text-foreground/90">{e.sender}</strong></span>
                                      <span>To: <strong className="text-foreground/90">{e.recipients.join(", ")}</strong></span>
                                    </div>

                                    {/* Bubble layout */}
                                    <div className="flex flex-col gap-2">
                                      <div className="flex items-start gap-2.5">
                                        <div className="flex h-7 w-7 shrink-0 select-none items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-[10px] font-semibold text-primary uppercase">
                                          {e.sender.slice(0, 2)}
                                        </div>
                                        <div className="relative rounded-2xl rounded-tl-none bg-surface-3 px-3.5 py-2.5 text-xs text-foreground border border-border/60 max-w-[85%] shadow-sm">
                                          <div className="font-semibold text-primary text-[10px] mb-1">
                                            {e.sender}
                                          </div>
                                          <div className="leading-relaxed whitespace-pre-wrap">{e.message_text}</div>
                                          <div className="text-[9px] text-muted-foreground text-right mt-1.5 mono">
                                            {new Date(e.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    ];
                  })}
                </tbody>
              </table>
            </GlassCard>
          </>
        )}
      </div>
    </div>
  );
}

// Custom Premium Audio Player Component
function CustomAudioPlayer({ src, duration, transcript }: { src?: string; duration?: string; transcript: string }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);
  }, [src]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch((err) => console.log("Audio play blocked", err));
      setIsPlaying(true);
    }
  };

  const handleTimeUpdate = () => {
    if (!audioRef.current) return;
    const current = audioRef.current.currentTime;
    const durationVal = audioRef.current.duration || totalDuration || 0;
    setCurrentTime(current);
    if (durationVal > 0) {
      setProgress((current / durationVal) * 100);
    }
  };

  const handleLoadedMetadata = () => {
    if (!audioRef.current) return;
    setTotalDuration(audioRef.current.duration);
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || !totalDuration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const seekTime = (clickX / width) * totalDuration;
    audioRef.current.currentTime = seekTime;
    setCurrentTime(seekTime);
    setProgress((seekTime / totalDuration) * 100);
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return "00:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  const heights = [4, 6, 3, 8, 5, 7, 4, 9, 6, 3, 8, 5, 7, 4, 9, 6, 3, 8, 5, 7, 4, 9, 6, 3, 8, 5, 7, 4, 9, 6, 3, 8];

  return (
    <div className="p-4 rounded-lg border border-border bg-surface-2/65 max-w-xl space-y-3.5 shadow-lg backdrop-blur-md">
      {src && (
        <audio
          ref={audioRef}
          src={src}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={handleEnded}
          className="hidden"
        />
      )}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-semibold text-primary flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
          <span className="relative flex h-2 w-2">
            {isPlaying && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            )}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${isPlaying ? "bg-red-500" : "bg-muted-foreground/60"}`}></span>
          </span>
          {isPlaying ? "🔴 Audio Stream Active" : "🔈 Audio Intercept"}
        </span>
        <span className="mono bg-surface-3 px-2 py-0.5 rounded text-foreground font-medium text-[10.5px]">
          Duration: {duration ?? "1m 30s"}
        </span>
      </div>

      {/* Progress & Waveform style bars */}
      <div className="flex items-end gap-1 py-1.5 px-3 h-12 bg-surface-3/30 rounded border border-border/40 justify-center">
        {Array.from({ length: 32 }).map((_, idx) => {
          const baseHeight = heights[idx % heights.length];
          const isPlayed = progress > (idx / 32) * 100;
          
          // Generate a dynamic height scale factor if playing
          let scale = 10;
          if (isPlaying) {
            scale = 10 + Math.sin(currentTime * 8 + idx) * 3 + (Math.random() * 2);
          }
          const finalHeight = Math.max(10, Math.min(100, baseHeight * scale));

          return (
            <div
              key={idx}
              className={`w-1 rounded-full transition-all duration-150 ${isPlayed ? "bg-primary" : "bg-muted-foreground/30"}`}
              style={{
                height: `${finalHeight}%`,
              }}
            />
          );
        })}
      </div>

      {/* Control bar */}
      <div className="flex items-center gap-3">
        <button
          onClick={togglePlay}
          className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground hover:scale-105 transition"
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
        </button>

        {/* Custom seekable track */}
        <div 
          onClick={handleSeek}
          className="flex-1 h-1.5 bg-surface-3 rounded-full cursor-pointer relative overflow-hidden group"
        >
          <div 
            className="h-full bg-primary transition-all duration-75 rounded-full" 
            style={{ width: `${progress}%` }} 
          />
        </div>

        <div className="mono text-[10.5px] text-muted-foreground min-w-[75px] text-right">
          {formatTime(currentTime)} / {formatTime(totalDuration || (duration ? parseDuration(duration) : 0))}
        </div>
      </div>

      <div className="text-xs text-muted-foreground border-t border-border/30 pt-3">
        <span className="font-semibold text-foreground/80">Call Transcript summary:</span>{" "}
        {transcript}
      </div>
    </div>
  );
}

// Helper to resolve custom local audio URLs
function getAudioUrl(url: string | undefined | null) {
  if (!url) return undefined;
  if (url === "/media_audio_voicemail_wav.wav") {
    return "http://localhost:8000/api/v1/investigation/download-report/case_zero/voicemail.wav";
  }
  if (url === "/media_audio_dispatch_wav.wav") {
    return "http://localhost:8000/api/v1/investigation/download-report/project_nightfall/dispatch.wav";
  }
  if (url.startsWith("/")) {
    return `http://localhost:8000/api/v1/investigation/download-report${url}`;
  }
  return url;
}

// Utility to parse text duration to seconds (e.g. "1m 30s" -> 90)
function parseDuration(dStr: string) {
  let secs = 0;
  const mMatch = dStr.match(/(\d+)m/);
  const sMatch = dStr.match(/(\d+)s/);
  if (mMatch) secs += parseInt(mMatch[1]) * 60;
  if (sMatch) secs += parseInt(sMatch[1]);
  return secs || 90;
}

// Smart sender badge — shows phone number, @handle, or email with appropriate styling per channel
function SenderBadge({ value, channel }: { value: string; channel: string }) {
  if (!value) return <span className="text-muted-foreground">—</span>;

  const isCall = channel === "call" || channel === "phone";
  const isChat = channel === "chat";
  const isSms = channel === "sms";

  // Phone number only pattern e.g. "+1 (555) 012-3456"
  const isPhoneOnly = /^\+[\d\s\-().]+$/.test(value.trim());
  // Name + number pattern e.g. "Dev Singh (+1 ...)"
  const nameNumber = value.match(/^(.+?)\s*\((\+[\d\s\-().]+)\)$/);
  // @handle
  const isHandle = value.startsWith("@");

  if (isCall && isPhoneOnly) {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-foreground">
        <span className="text-muted-foreground text-[10px]">📞</span>
        {value}
      </span>
    );
  }

  if ((isSms || isCall || isChat) && nameNumber) {
    return (
      <span className="flex flex-col leading-tight">
        <span className="font-medium text-foreground text-xs">{nameNumber[1]}</span>
        <span className="mono text-[10px] text-muted-foreground">{nameNumber[2]}</span>
      </span>
    );
  }

  if (isChat && isHandle) {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-primary font-semibold">
        {value}
      </span>
    );
  }

  // Fallback: plain text (email or unknown)
  return <span className="truncate block max-w-[160px] text-[11px] text-foreground/80">{value}</span>;
}
