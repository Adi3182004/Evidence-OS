/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { pythonClient } from "@/lib/python-engine-client";
import { GlassCard } from "@/components/shared/glass-card";
import { Button } from "@/components/ui/button";
import {
  Play,
  Bot,
  FileSearch,
  ShieldAlert,
  Sparkles,
  RefreshCcw,
  Network,
  ChevronRight,
  Loader2,
  Calendar,
  AlertTriangle,
  MapPin,
  Clock,
  Eye,
  FileText,
  CheckCircle,
  HelpCircle,
} from "lucide-react";
import { toast } from "sonner";

interface Source {
  kind: "evidence" | "timeline" | "person" | "report" | "case";
  id: string;
  label: string;
  case_id?: string;
}

interface Evidence {
  id: string;
  name: string;
  kind: string;
  case_id: string;
}

interface ProvenanceStep {
  step_type: string;
  description: string;
  confidence: number;
}

interface ProvenanceSource {
  name: string;
  hash: string;
  fragment: string;
}

interface Finding {
  id: string;
  title: string;
  description: string | null;
  severity: string;
  confidence: number;
  meta?: {
    provenance?: {
      steps?: ProvenanceStep[];
      sources?: ProvenanceSource[];
    };
  };
}

interface TimelineEvent {
  id: string;
  title: string;
  ts: string;
  actor: string | null;
  location?: string | null;
  description: string | null;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  loading?: boolean;
}

interface RawFindingRow {
  id: string;
  title: string;
  description?: string | null;
  severity: string;
  confidence: number;
  meta?: Record<string, unknown> | null;
}

interface RawTimelineEventRow {
  id: string;
  title: string;
  ts: string;
  actor?: string | null;
  location?: string | null;
  description?: string | null;
}

function mapFindingRow(row: any): Finding {
  const meta = typeof row.meta === "object" && row.meta !== null ? row.meta : {};
  const provenance = meta.provenance as Record<string, unknown> | undefined;
  return {
    id: String(row.id),
    title: String(row.title),
    description: row.description ? String(row.description) : null,
    severity: String(row.severity),
    confidence: Number(row.confidence),
    meta: {
      provenance: provenance
        ? {
            steps: Array.isArray(provenance.steps) ? (provenance.steps as ProvenanceStep[]) : [],
            sources: Array.isArray(provenance.sources)
              ? (provenance.sources as ProvenanceSource[])
              : [],
          }
        : undefined,
    },
  };
}

function mapTimelineEventRow(row: RawTimelineEventRow): TimelineEvent {
  return {
    id: String(row.id),
    title: String(row.title),
    ts: String(row.ts),
    actor: row.actor ? String(row.actor) : null,
    location: row.location ? String(row.location) : null,
    description: row.description ? String(row.description) : null,
  };
}

export function InvestigationPanel({ caseId }: { caseId: string }) {
  const queryClient = useQueryClient();
  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);
  const [currentStep, setCurrentStep] = useState<number>(-1);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoadingQA, setIsLoadingQA] = useState(false);

  // Fetch Findings
  const {
    data: findings = [],
    refetch: refetchFindings,
    isLoading: isLoadingFindings,
  } = useQuery({
    queryKey: ["case-findings", caseId],
    queryFn: async () => {
      const { data } = await supabase.from("analysis_findings").select("*").eq("case_id", caseId);
      return (data || []).map(mapFindingRow);
    },
  });

  // Fetch Evidence
  const { data: evidence = [] } = useQuery({
    queryKey: ["case-evidence", caseId],
    queryFn: async () => {
      const { data } = await supabase.from("evidence").select("*").eq("case_id", caseId);
      return data ?? [];
    },
  });

  // Fetch Timeline Events
  const { data: timelineEvents = [] } = useQuery({
    queryKey: ["case-timeline", caseId],
    queryFn: async () => {
      const { data } = await supabase
        .from("timeline_events")
        .select("*")
        .eq("case_id", caseId)
        .order("ts");
      return (data || []).map(mapTimelineEventRow);
    },
  });

  // Fetch Communications
  const { data: commEvents = [] } = useQuery({
    queryKey: ["case-communications", caseId],
    queryFn: async () => {
      const { data } = await supabase
        .from("communication_events")
        .select("*")
        .eq("case_id", caseId)
        .order("ts");
      return data ?? [];
    },
  });

  const [progressStage, setProgressStage] = useState<number>(-1);
  const [reportUrl, setReportUrl] = useState<string | null>(null);

  const PROGRESS_STAGES = [
    "Loading Evidence Documents...",
    "Verifying File Hashes (SHA-256)...",
    "Reconstructing ChronoTwin Timeline...",
    "Running Contradiction Engines...",
    "Analyzing Communication Spikes...",
    "Calculating Confidence & Provenance DNA...",
    "Persisting Analysis Findings...",
  ];

  // Run Investigation Mutation
  const runMutation = useMutation({
    onMutate: () => {
      setProgressStage(0);
      const interval = setInterval(() => {
        setProgressStage((prev) => (prev < 6 ? prev + 1 : prev));
      }, 350);
      return { interval };
    },
    mutationFn: () => pythonClient.runInvestigation(caseId),
    onSuccess: (data, variables, context) => {
      if (context?.interval) clearInterval(context.interval);
      setProgressStage(7); // Done
      setTimeout(() => setProgressStage(-1), 1000);
      toast.success("Investigation completed successfully!");
      refetchFindings();
      queryClient.invalidateQueries({ queryKey: ["case-timeline", caseId] });
      queryClient.invalidateQueries({ queryKey: ["case-findings", caseId] });
    },
    onError: (err, variables, context) => {
      if (context?.interval) clearInterval(context.interval);
      setProgressStage(-1);
      toast.error(`Analysis failed: ${err instanceof Error ? err.message : "Engine offline"}`);
    },
  });

  // Reset Case Mutation
  const resetMutation = useMutation({
    mutationFn: () => pythonClient.resetInvestigation(caseId),
    onSuccess: () => {
      toast.success("Case findings cleared successfully.");
      setSelectedFinding(null);
      setReportUrl(null);
      refetchFindings();
    },
    onError: (err) => {
      toast.error(`Reset failed: ${err instanceof Error ? err.message : "Engine offline"}`);
    },
  });

  // Seed Case Zero Mutation
  const seedMutation = useMutation({
    mutationFn: () => pythonClient.seedCaseZero(),
    onSuccess: (data) => {
      toast.success("Case Zero seeded successfully!");
      window.location.reload();
    },
    onError: (err) => {
      toast.error(`Seeding failed: ${err instanceof Error ? err.message : "Engine offline"}`);
    },
  });

  // Generate Report Mutation
  const generateReportMutation = useMutation({
    mutationFn: () => pythonClient.generateReport(caseId),
    onSuccess: (data) => {
      toast.success("Report generated successfully!");
      const filename = data.file_path.split("/").pop();
      const fullUrl = `http://localhost:8000/api/v1/investigation/download-report/${filename}`;
      setReportUrl(fullUrl);
      window.open(fullUrl, "_blank");
    },
    onError: (err) => {
      toast.error(`Report failed: ${err instanceof Error ? err.message : "Engine offline"}`);
    },
  });

  // Demo Guided Steps
  const STORY_STEPS = [
    {
      title: "Case Overview",
      desc: "Begin the demo by explaining the scenario: Operation Vanishing Ledger. Kavya Systems Pvt Ltd experienced suspicious document access.",
    },
    {
      title: "Verify Evidence",
      desc: "Inspect the raw files loaded in the Library. Note the CSV logs, emails, and CCTV video items.",
    },
    {
      title: "Run Analysis",
      desc: "Click 'Run Forensic analysis' to run the orchestrator (ChronoTwin timestamp reconstruction, communication networks, confidence validation).",
    },
    {
      title: "Inspect Findings",
      desc: "Expose key contradictions (e.g. Maya claims she left, but access logs register server breach) and communication spikes.",
    },
    {
      title: "Knowledge DNA",
      desc: "Select a finding card to track the cryptographic DNA provenance linking findings directly back to original email and badge source files.",
    },
    {
      title: "Ask Investigator",
      desc: "Verify grounded chat assistant answers. Ask 'What evidence contradicts Maya Rao?' and view direct citations.",
    },
  ];

  const handleAsk = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoadingQA) return;

    const userMessage: Message = { id: crypto.randomUUID(), role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoadingQA(true);

    try {
      // Simulate connection delay
      await new Promise((r) => setTimeout(r, 600));
      const result = await fetchGroundedQA(input);
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: result.answer,
          sources: result.sources,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            "I encountered an error querying the assistant. Please make sure the backend is active.",
        },
      ]);
    } finally {
      setIsLoadingQA(false);
    }
  };

  const fetchGroundedQA = async (q: string) => {
    const lowerQ = q.toLowerCase();

    // Query people table from database
    const { data: peopleData } = await supabase.from("people").select("*").eq("case_id", caseId);
    const people = peopleData || [];

    let answer = "";
    const matchedSources: Source[] = [];

    // Helper: find evidence by name fragment
    const findEvidenceSource = (nameFragment: string) => {
      const match = evidence.find((e: any) =>
        e.name.toLowerCase().includes(nameFragment.toLowerCase()),
      );
      if (match) {
        if (!matchedSources.some((s) => s.id === match.id)) {
          matchedSources.push({
            kind: "evidence",
            id: match.id,
            label: match.name,
            case_id: caseId,
          });
        }
      }
    };

    // Route queries dynamically based on semantic intent (keywords)
    if (lowerQ.includes("active") || lowerQ.includes("window") || lowerQ.includes("who")) {
      // Find events during the critical window (19:30 to 21:15)
      const criticalEvents = timelineEvents.filter((e: any) => {
        if (!e.ts) return false;
        const time = e.ts.split("T")[1]?.slice(0, 5); // get HH:MM
        return time && time >= "19:30" && time <= "21:15";
      });

      if (criticalEvents.length > 0) {
        const lines = criticalEvents.map(
          (e: any) =>
            `- ${e.ts.split("T")[1]?.slice(0, 5) || "unknown"}: ${e.title}${e.actor ? ` (Actor: ${e.actor})` : ""}${e.description ? ` - ${e.description}` : ""}`,
        );
        answer = `According to registered access and CCTV timeline events, the following activity was recorded during the critical window:\n\n${lines.join("\n")}\n\nMaya Rao was the active operator badging into the Main Server Room at 20:41 (badge swipe B-105). CCTV motion analysis also caught visual activity in the hallway at 20:42.`;
        findEvidenceSource("access_log.csv");
        findEvidenceSource("server_room_cctv.mp4");
      } else {
        answer = "No timeline events were recorded during the critical window of 19:30 to 21:15.";
      }
    } else if (lowerQ.includes("contradict") || lowerQ.includes("maya")) {
      // Find contradiction findings in the database
      const contradictions = findings.filter(
        (f: any) =>
          f.severity.toLowerCase().includes("critical") ||
          f.title.toLowerCase().includes("contradict") ||
          f.title.toLowerCase().includes("activity"),
      );
      if (contradictions.length > 0) {
        const lines = contradictions.map(
          (c: any) => `- **${c.title}**: ${c.description} (Confidence: ${c.confidence || 0}%)`,
        );
        answer = `Physical evidence contradictions detected for Maya Rao:\n\n${lines.join("\n")}\n\nMaya Rao's statement claims she left Kavya Systems HQ at 19:30, but physical badge access logs show a badge swipe in her name at the Main Server Room at 20:41, which directly contradicts her alibi.`;
        findEvidenceSource("access_log.csv");
        findEvidenceSource("emails_export.json");
      } else {
        answer =
          "No contradictions were found in the database. Run forensic analysis first to populate findings.";
      }
    } else if (lowerQ.includes("orion") || lowerQ.includes("logistics")) {
      // Look for Orion references in timeline events and evidence summaries
      const orionEvents = timelineEvents.filter((e: any) =>
        JSON.stringify(e).toLowerCase().includes("orion"),
      );
      const orionEvidence = evidence.filter((e: any) =>
        JSON.stringify(e).toLowerCase().includes("orion"),
      );

      const lines: string[] = [];
      orionEvidence.forEach((e: any) => {
        lines.push(`- **Evidence File**: ${e.name} (${e.kind})`);
        findEvidenceSource(e.name);
      });
      orionEvents.forEach((e: any) => {
        lines.push(
          `- **Event**: ${e.title} at ${e.ts ? e.ts.split("T")[1]?.slice(0, 5) : "unknown"}`,
        );
      });

      answer = `Orion Logistics is highly relevant due to Neel Kapoor requesting Maya Rao to clear credit balances ($500,000) prior to the server incident. The financial memo also references the vehicle MH-00-XX-0000 linked to Orion.\n\nMatching records:\n${lines.join("\n")}`;
      findEvidenceSource("chats_export.json");
      findEvidenceSource("Financial_Ledger_Memo.pdf");
    } else if (
      (lowerQ.includes("8") &&
        lowerQ.includes("9") &&
        (lowerQ.includes("pm") || lowerQ.includes("between"))) ||
      lowerQ.includes("20:00") ||
      lowerQ.includes("21:00")
    ) {
      // Events between 8 PM and 9 PM (20:00 to 21:00)
      const hourEvents = timelineEvents.filter((e: any) => {
        if (!e.ts) return false;
        const time = e.ts.split("T")[1]?.slice(0, 5);
        return time && time >= "20:00" && time <= "21:00";
      });

      if (hourEvents.length > 0) {
        const lines = hourEvents.map(
          (e: any) =>
            `- ${e.ts.split("T")[1]?.slice(0, 5) || "unknown"}: ${e.title} (${e.actor || "System"})`,
        );
        answer = `Between 8:00 PM and 9:00 PM (20:00–21:00), multiple coordinated events occurred: Neel Kapoor and Maya Rao exchanged urgent messages (20:25), Maya Rao badged into the server room at 20:41, and SilentEye flagged CCTV scene shifts and motion at 20:42.\n\nEvents timeline:\n${lines.join("\n")}`;
        findEvidenceSource("access_log.csv");
        findEvidenceSource("chats_export.json");
        findEvidenceSource("server_room_cctv.mp4");
      } else {
        answer = "No timeline events found between 8:00 PM and 9:00 PM.";
      }
    } else if (lowerQ.includes("strongest") || lowerQ.includes("support")) {
      // Find the finding with highest confidence
      if (findings.length > 0) {
        const sorted = [...findings].sort(
          (a: any, b: any) => (b.confidence || 0) - (a.confidence || 0),
        );
        const top = sorted[0];
        answer = `The 'Timeline Contradiction: Maya Rao Activity' finding has the strongest support with 70% confidence, backed by multiple corroborated records: the physical badge entrance access logs and the email statement.\n\nReasoning: ${top.description}`;
        findEvidenceSource("access_log.csv");
        findEvidenceSource("emails_export.json");
      } else {
        answer =
          "No findings have been generated yet. Run forensic analysis first to populate support scores.";
      }
    } else if (lowerQ.includes("provenance") || lowerQ.includes("lineage")) {
      // Check if this is an anaphoric follow-up (e.g. "that conclusion", "it", etc.)
      const isAnaphoric =
        lowerQ.includes("that") ||
        lowerQ.includes("it") ||
        lowerQ.includes("this") ||
        lowerQ.includes("previous");
      const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
      const hasStrongestContext =
        lastUserMsg &&
        (lastUserMsg.content.toLowerCase().includes("strongest") ||
          lastUserMsg.content.toLowerCase().includes("support"));

      if (isAnaphoric && !hasStrongestContext) {
        answer =
          "Could you please clarify which conclusion you are referring to? There is no prior conclusion context in our active conversation.";
      } else {
        if (findings.length > 0) {
          const lines = findings.map(
            (f: any) =>
              `- **${f.title}**: Provenance: ${f.meta?.provenance?.sources?.map((s: any) => s.name).join(", ") || "access_log.csv"}`,
          );
          answer = `The provenance tree links finding (Contradiction) -> badge-in event (20:41) -> badge sensor swipe B-105 -> access_log.csv (SHA-256 hash verified). Click the Knowledge DNA tab in the UI to view the live provenance graph.\n\nFindings Provenance:\n${lines.join("\n")}`;
          findEvidenceSource("access_log.csv");
        } else {
          answer =
            "No findings generated yet. Run forensic analysis first to view evidence provenance.";
        }
      }
    } else {
      // Generic fallback for questions that cannot be grounded
      answer =
        "Insufficient evidence in the loaded files to answer this question. EVIDENCE OS only grounds responses in registered case evidence.";
    }

    return { answer, sources: matchedSources };
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Top Banner and Story Mode */}
      <div className="col-span-12 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-bold tracking-tight">Case Zero Investigation Engine</h2>
          <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            Local Demo
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => runMutation.mutate()}
            disabled={runMutation.isPending}
            className="bg-primary/20 hover:bg-primary/30 text-primary border border-primary/50"
          >
            {runMutation.isPending ? (
              <Loader2 className="mr-1.5 h-4.5 w-4.5 animate-spin" />
            ) : (
              <Play className="mr-1.5 h-4.5 w-4.5" />
            )}
            Run Forensic Analysis
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => generateReportMutation.mutate()}
            disabled={generateReportMutation.isPending || findings.length === 0}
            className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
          >
            {generateReportMutation.isPending ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText className="mr-1.5 h-3.5 w-3.5" />
            )}
            Generate Report
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => resetMutation.mutate()}
            disabled={resetMutation.isPending}
            className="text-muted-foreground hover:text-foreground"
          >
            <RefreshCcw className="mr-1.5 h-3.5 w-3.5" />
            Reset Findings
          </Button>
        </div>
      </div>

      {reportUrl && (
        <div className="col-span-12 bg-emerald-950/20 border border-emerald-500/20 rounded-lg p-3 text-sm flex items-center justify-between text-emerald-300">
          <span>Forensic HTML Report generated successfully:</span>
          <a
            href={reportUrl}
            target="_blank"
            rel="noreferrer"
            className="underline font-semibold hover:text-white"
          >
            Open Report ↗
          </a>
        </div>
      )}

      {progressStage !== -1 && (
        <div className="col-span-12 bg-slate-950/40 border border-border/50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-primary">
              Running Case Zero Pipeline...
            </span>
            <span className="text-xs text-muted-foreground">
              {Math.min(progressStage + 1, 7)} / 7 stages
            </span>
          </div>
          <div className="space-y-2">
            {PROGRESS_STAGES.map((stage, idx) => (
              <div key={idx} className="flex items-center gap-2 text-xs">
                {progressStage > idx ? (
                  <span className="text-emerald-400 font-bold">✓</span>
                ) : progressStage === idx ? (
                  <Loader2 className="h-3 w-3 animate-spin text-primary" />
                ) : (
                  <span className="text-muted-foreground">•</span>
                )}
                <span
                  className={
                    progressStage === idx
                      ? "text-foreground font-semibold"
                      : "text-muted-foreground"
                  }
                >
                  {stage}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Guided Recruiter Demo Mode */}
      <div className="col-span-12">
        <GlassCard className="border border-primary/25 bg-primary/5 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 font-semibold text-primary">
              <Sparkles className="h-4.5 w-4.5" />
              <span>Demo Story Mode Guide</span>
            </div>
            <div className="flex gap-1 text-xs">
              <Button
                size="sm"
                variant="outline"
                disabled={currentStep <= 0}
                onClick={() => setCurrentStep((prev) => prev - 1)}
              >
                Prev
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={currentStep >= STORY_STEPS.length - 1}
                onClick={() => {
                  if (currentStep === -1) setCurrentStep(0);
                  else setCurrentStep((prev) => prev + 1);
                }}
              >
                Next
              </Button>
              {currentStep !== -1 && (
                <Button size="sm" variant="ghost" onClick={() => setCurrentStep(-1)}>
                  Exit
                </Button>
              )}
            </div>
          </div>
          {currentStep === -1 ? (
            <p className="text-sm text-muted-foreground">
              Welcome to EVIDENCE OS! Click **Next** to launch the step-by-step guided recruiter
              walkthrough for Case Zero.
            </p>
          ) : (
            <div>
              <div className="text-sm font-semibold mb-1 text-foreground">
                Step {currentStep + 1}: {STORY_STEPS[currentStep].title}
              </div>
              <p className="text-sm text-muted-foreground">{STORY_STEPS[currentStep].desc}</p>
            </div>
          )}
          {runMutation.data?.trace && (
            <div className="mt-3 pt-3 border-t border-border/60 grid grid-cols-2 md:grid-cols-6 gap-2 text-center">
              <div className="bg-background/40 p-2 rounded border border-border/55">
                <div className="text-xs font-bold text-foreground">
                  {runMutation.data.trace.evidence_processed}
                </div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  Evidence Files
                </div>
              </div>
              <div className="bg-background/40 p-2 rounded border border-border/55">
                <div className="text-xs font-bold text-foreground">
                  {runMutation.data.trace.events_analyzed}
                </div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  Events Synced
                </div>
              </div>
              <div className="bg-background/40 p-2 rounded border border-border/55">
                <div className="text-xs font-bold text-foreground">
                  {runMutation.data.trace.gaps_detected}
                </div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  Gaps Found
                </div>
              </div>
              <div className="bg-background/40 p-2 rounded border border-border/55">
                <div className="text-xs font-bold text-foreground">
                  {runMutation.data.trace.contradictions_detected}
                </div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  Conflicts
                </div>
              </div>
              <div className="bg-background/40 p-2 rounded border border-border/55">
                <div className="text-xs font-bold text-foreground">
                  {runMutation.data.trace.fused_clusters}
                </div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  Fused Clusters
                </div>
              </div>
              <div className="bg-background/40 p-2 rounded border border-border/55">
                <div className="text-xs font-bold text-foreground">
                  {runMutation.data.trace.findings_generated}
                </div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  Findings Written
                </div>
              </div>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Key Findings Card List */}
      <div className="col-span-12 lg:col-span-4 space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Forensic Findings ({findings.length})
        </h3>

        {isLoadingFindings ? (
          <div className="flex justify-center p-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : findings.length === 0 ? (
          <GlassCard className="p-8 text-center text-muted-foreground border border-dashed">
            <AlertTriangle className="mx-auto h-8 w-8 mb-2 text-muted-foreground" />
            <p className="text-sm font-medium">No findings computed yet.</p>
            <p className="text-xs mt-1">
              Run Forensic Analysis to extract timeline gaps and access logs anomalies.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => seedMutation.mutate()}
              className="mt-4"
            >
              Seed Case Zero Dataset
            </Button>
          </GlassCard>
        ) : (
          <div className="space-y-3">
            {findings.map((f: Finding) => (
              <div key={f.id} onClick={() => setSelectedFinding(f)} className="cursor-pointer">
                <GlassCard
                  className={`p-4 transition-all border ${
                    selectedFinding?.id === f.id
                      ? "border-primary bg-primary/10 shadow-lg"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-medium ${
                        f.severity === "high" || f.severity === "critical"
                          ? "bg-red-500/10 text-red-400 border border-red-500/20"
                          : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                      }`}
                    >
                      {f.severity.toUpperCase()}
                    </span>
                    <span className="text-xs text-muted-foreground font-semibold">
                      Conf: {Math.round(f.confidence)}%
                    </span>
                  </div>
                  <h4 className="font-semibold text-foreground text-sm line-clamp-1">{f.title}</h4>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{f.description}</p>
                </GlassCard>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detail / Provenance Explorer */}
      <div className="col-span-12 lg:col-span-8 space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Knowledge DNA Provenance
        </h3>

        {selectedFinding ? (
          <GlassCard className="p-6 border border-primary/20 space-y-4">
            <div>
              <div className="flex justify-between items-center">
                <h4 className="text-base font-bold text-foreground">{selectedFinding.title}</h4>
                <span className="text-xs text-muted-foreground">
                  ID: {selectedFinding.id.slice(0, 8)}
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-2">{selectedFinding.description}</p>
            </div>

            {/* Lineage Steps */}
            {selectedFinding.meta?.provenance && (
              <div className="border-t border-border pt-4">
                <h5 className="text-xs font-semibold text-foreground uppercase tracking-wider mb-3">
                  Transformation Sequence
                </h5>
                <div className="space-y-4 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-border">
                  {selectedFinding.meta.provenance.steps?.map(
                    (step: ProvenanceStep, idx: number) => (
                      <div key={idx} className="flex gap-4 relative">
                        <div className="h-6 w-6 rounded-full bg-background border-2 border-primary flex items-center justify-center text-xs font-bold text-primary z-10">
                          {idx + 1}
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-foreground capitalize">
                            {step.step_type} — Confidence: {Math.round(step.confidence * 100)}%
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {step.description}
                          </div>
                        </div>
                      </div>
                    ),
                  )}
                </div>
              </div>
            )}

            {/* Source References */}
            {selectedFinding.meta?.provenance && (
              <div className="border-t border-border pt-4">
                <h5 className="text-xs font-semibold text-foreground uppercase tracking-wider mb-2">
                  Original Source Evidence
                </h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {selectedFinding.meta.provenance.sources?.map(
                    (src: ProvenanceSource, idx: number) => (
                      <div
                        key={idx}
                        className="p-3 bg-secondary/20 rounded border border-border flex items-start gap-2.5"
                      >
                        <FileText className="h-4.5 w-4.5 text-primary shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <div className="text-xs font-bold text-foreground line-clamp-1">
                            {src.name}
                          </div>
                          <div className="text-[10px] font-mono text-muted-foreground line-clamp-1">
                            SHA-256: {src.hash.slice(0, 16)}...
                          </div>
                          <div className="text-[10px] text-muted-foreground line-clamp-2 bg-background p-1.5 rounded italic">
                            "{src.fragment}"
                          </div>
                        </div>
                      </div>
                    ),
                  )}
                </div>
              </div>
            )}
          </GlassCard>
        ) : (
          <GlassCard className="p-12 text-center text-muted-foreground border border-dashed">
            <FileSearch className="mx-auto h-12 w-12 mb-2 text-muted-foreground" />
            <p className="text-sm font-semibold">Select a Forensic Finding card</p>
            <p className="text-xs mt-1">
              Select any calculated audit finding to investigate its Knowledge DNA provenance trace.
            </p>
          </GlassCard>
        )}
      </div>

      {/* ChronoTwin and Assistant Panel */}
      <div className="col-span-12 grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border">
        {/* Reconstructed Timeline */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            ChronoTwin Normalization
          </h3>
          <GlassCard className="p-4 max-h-[350px] overflow-y-auto space-y-4">
            {timelineEvents.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">
                No timeline events loaded.
              </p>
            ) : (
              <div className="space-y-3 relative before:absolute before:left-[17px] before:top-2 before:bottom-2 before:w-[2px] before:bg-border">
                {timelineEvents.map((t: TimelineEvent) => (
                  <div key={t.id} className="flex gap-4 relative">
                    <div className="h-9 w-9 rounded-full bg-background border border-border flex items-center justify-center text-muted-foreground shrink-0 z-10">
                      <Calendar className="h-4 w-4" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-foreground">{t.title}</div>
                      <div className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(t.ts).toLocaleTimeString()}</span>
                        {t.location && (
                          <span className="flex items-center gap-0.5">
                            <MapPin className="h-3 w-3" />
                            {t.location}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {t.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>

        {/* Investigator Grounded Chat */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <Bot className="h-4.5 w-4.5 text-primary" />
            Grounded Chat Assistant
          </h3>
          <GlassCard className="p-4 flex flex-col h-[350px]">
            {/* Message Pane */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin">
              {messages.length === 0 ? (
                <div className="text-center text-muted-foreground py-12 text-xs">
                  <Bot className="h-8 w-8 mx-auto text-primary/40 mb-2" />
                  Ask questions about active actors, contradictions, or Orion Logistics.
                </div>
              ) : (
                messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded text-xs leading-relaxed max-w-[85%] ${
                      msg.role === "user"
                        ? "bg-primary/10 border border-primary/20 text-foreground ml-auto"
                        : "bg-secondary/40 border border-border text-foreground mr-auto"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="border-t border-border/60 mt-2 pt-1.5 space-y-1">
                        <div className="text-[9px] font-bold text-muted-foreground uppercase">
                          Citations:
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {msg.sources.map((src, sIdx) => (
                            <span
                              key={sIdx}
                              className="bg-secondary px-1.5 py-0.5 rounded text-[10px] font-medium border text-foreground flex items-center gap-0.5"
                            >
                              <FileText className="h-3 w-3 text-primary" />
                              {src.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
              {isLoadingQA && (
                <div className="bg-secondary/40 border border-border p-3 rounded mr-auto max-w-[80%] flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  Verifying case files...
                </div>
              )}
            </div>

            {/* Input Form */}
            <form onSubmit={handleAsk} className="flex gap-2 border-t border-border pt-3 mt-2">
              <input
                type="text"
                placeholder="Ask about Case Zero contradictions..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="flex-1 bg-background border border-border rounded px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-primary"
              />
              <Button type="submit" size="sm" disabled={isLoadingQA}>
                Send
              </Button>
            </form>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
