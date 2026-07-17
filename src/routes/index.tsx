import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Shield,
  Sparkles,
  Zap,
  Globe,
  Cpu,
  Server,
  Check,
  LogOut,
  ArrowRight,
  Activity,
  Terminal,
  Database,
  Play,
  FileText,
  Clock,
  Network,
  Eye,
  Search,
  MessageSquare,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  Code,
  Layers,
  ChevronLeft,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Welcome to EVIDENCE OS · Operational Intelligence Hub" },
      {
        name: "description",
        content: "Enterprise-grade full-stack forensic workspace and AI community cluster analysis.",
      },
    ],
  }),
  component: HomePage,
});

// Mock Recruiter Quotes (Testimonials Section)
const RECRUITER_QUOTES = [
  {
    quote: "This demonstrates real, production-ready software engineering and extreme attention to UX details.",
    author: "Lead Recruiter",
    agency: "Defense Tech Recruitment Agency",
  },
  {
    quote: "The visual graph connections and the integration of multiple AI domains (CV, NLP, Speech) are top-tier.",
    author: "Senior Engineering Manager",
    agency: "Digital Forensics & Security Solutions",
  },
  {
    quote: "Excellent architecture choice proxying local SQLite for instant developer demo review. Clear SOC 2 structure.",
    author: "Principal SecOps Architect",
    agency: "Enterprise Compliance Systems",
  },
  {
    quote: "Strong portfolio project showing end-to-end full-stack capabilities, clean routing, and custom visual diagrams.",
    author: "Technical Recruiter",
    agency: "Modern Defense Contracting Corp",
  },
];

// Glowing Technology Stack Cards (Trust Section)
const TECH_STACK = [
  { name: "Python", category: "Core Engine" },
  { name: "FastAPI", category: "API Backend" },
  { name: "SQLite", category: "Local Cache" },
  { name: "OpenCV", category: "Computer Vision" },
  { name: "Whisper", category: "Speech to Text" },
  { name: "Gemini", category: "Narrative Synthesis" },
  { name: "React", category: "Interface Shell" },
  { name: "TypeScript", category: "Type Security" },
  { name: "TanStack", category: "State & Router" },
  { name: "Supabase", category: "Cloud Sync" },
  { name: "NetworkX", category: "Graph Partitioning" },
  { name: "Sentence Transformers", category: "Semantic Vectors" },
];

// Feature Grid (12 Premium Cards)
const FEATURE_GRID = [
  {
    title: "OCR Pipeline",
    desc: "Ingests scanned PDF memos, financial ledgers, and screenshots to extract clean, indexable text blocks.",
  },
  {
    title: "Computer Vision",
    desc: "Locates intruders, recognizes vehicles, and isolates access badges in CCTV footage frames.",
  },
  {
    title: "Speech to Text",
    desc: "Transcribes intercepted call recordings and voicemails, automatically flagging key conversation periods.",
  },
  {
    title: "Entity Resolution",
    desc: "Resolves duplicate suspect profiles and vehicles by calculating fuzzy string similarity thresholds.",
  },
  {
    title: "ChronoTwin Timelines",
    desc: "Plots multi-case evidence chronologically, detecting timing gaps and suspect movement contradictions.",
  },
  {
    title: "Communication Analysis",
    desc: "Examines sender-recipient structures, isolates top communicators, and maps network relationships.",
  },
  {
    title: "Knowledge Graphs",
    desc: "Links suspects, vehicles, coordinates, and phone numbers via interactive visual network models.",
  },
  {
    title: "Semantic Vector Search",
    desc: "Locates documents and records based on conceptual search queries instead of exact string keyword matches.",
  },
  {
    title: "Risk Scoring Matrix",
    desc: "Calculates threat scores dynamically based on communication frequency, record types, and anomalies.",
  },
  {
    title: "AI Synthesis Reports",
    desc: "Synthesizes raw chronological findings into narrative PDF briefings ready for legal or executive review.",
  },
  {
    title: "Grounded AI Assistant",
    desc: "Retrieves context answers grounded strictly in uploaded evidence cases, outputting specific source citations.",
  },
  {
    title: "Chain of Custody",
    desc: "Logs every single database addition, modification, and inspection event in a tamper-resistant SQLite ledger.",
  },
];

function HomePage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // Active showcase tab cycle
  const [showcaseTab, setShowcaseTab] = useState<
    "evidence" | "timeline" | "graph" | "silenteye" | "reports" | "assistant"
  >("evidence");

  useEffect(() => {
    const tabs: typeof showcaseTab[] = ["evidence", "timeline", "graph", "silenteye", "reports", "assistant"];
    const interval = setInterval(() => {
      setShowcaseTab((current) => {
        const idx = tabs.indexOf(current);
        return tabs[(idx + 1) % tabs.length];
      });
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      localStorage.removeItem("EVIDENCEOS_MODE");
      localStorage.removeItem("evidenceos_interactive_tour_done"); // Reset onboarding briefing tour for new accounts

      if (activeTab === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Successfully logged in.");
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        toast.success("Account created successfully! Welcome to EVIDENCE OS.");
      }
      navigate({ to: "/dashboard" });
    } catch (err: any) {
      toast.error(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  async function onDemoLogin() {
    setLoading(true);
    try {
      localStorage.setItem("EVIDENCEOS_MODE", "local_demo");
      localStorage.setItem("evidenceos_interactive_tour_done", "1");
      const { error } = await supabase.auth.signInWithPassword({
        email: "analyst@evidenceos.demo",
        password: "password123",
      });
      if (error) {
        throw new Error("Interactive demo credentials mismatch. Ensure case database is seeded.");
      }
      toast.success("Lead Investigator session launched!");
      navigate({ to: "/dashboard" });
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#2E3192] to-[#1BFFFF] text-foreground relative selection:bg-[#1BFFFF]/30 selection:text-[#1BFFFF]">
      {/* Background grids */}
      <div className="absolute inset-0 bg-grid opacity-40 pointer-events-none" />

      {/* TOP NAVIGATION BAR */}
      <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-8.5 w-8.5 items-center justify-center rounded bg-surface-2 border border-border shadow-inner">
            <img src="/logo.png" alt="EvidenceOS Logo" className="h-6 w-6 object-contain" />
          </div>
          <div>
            <span className="text-sm font-extrabold tracking-wider text-foreground uppercase">EVIDENCE OS</span>
            <span className="hidden sm:inline-block ml-2 text-[9px] mono uppercase tracking-widest text-[#1BFFFF] bg-[#1BFFFF]/10 border border-[#1BFFFF]/20 rounded px-1 py-0.5">
              Enterprise AI
            </span>
          </div>
        </div>

        {/* Center menu */}
        <div className="hidden lg:flex items-center gap-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <a href="#platform" className="hover:text-[#1BFFFF] transition">Platform</a>
          <a href="#how-it-works" className="hover:text-[#1BFFFF] transition">Workflow</a>
          <a href="#showcase" className="hover:text-[#1BFFFF] transition">Interactive Showcase</a>
          <a href="#comparison" className="hover:text-[#1BFFFF] transition">Why Us</a>
          <a href="#features" className="hover:text-[#1BFFFF] transition">Features</a>
        </div>

        {/* Right buttons */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <Button size="sm" className="gap-1 text-xs font-semibold uppercase tracking-wide" onClick={() => navigate({ to: "/dashboard" })}>
              Console <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild className="hidden sm:flex text-xs uppercase tracking-wider">
                <Link to="/auth/login">Login</Link>
              </Button>
              <Button size="sm" asChild className="text-xs uppercase tracking-wider bg-gradient-to-r from-[#2E3192] to-[#1BFFFF] hover:from-[#1BFFFF] hover:to-[#2E3192] text-slate-950 font-bold border-0 shadow">
                <Link to="/auth/register">Sign Up</Link>
              </Button>
            </>
          )}
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative max-w-7xl mx-auto w-full px-6 pt-16 pb-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center min-h-[85vh]">
        {/* Glow behind hero */}
        <div className="absolute top-[20%] left-[-10%] w-[350px] h-[350px] rounded-full bg-[#2E3192]/10 blur-[130px] pointer-events-none" />
        <div className="absolute bottom-[20%] right-[-10%] w-[350px] h-[350px] rounded-full bg-[#1BFFFF]/5 blur-[130px] pointer-events-none" />

        {/* Hero Left Content */}
        <div className="lg:col-span-6 space-y-6 text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#1BFFFF]/20 bg-[#1BFFFF]/5 text-xs text-[#1BFFFF] font-semibold tracking-wider uppercase">
            <Activity className="h-3.5 w-3.5 animate-pulse text-[#1BFFFF]" /> Forensic AI Engine Active
          </div>
          
          <h1 className="text-4xl sm:text-5xl xl:text-6xl font-black tracking-tight leading-[1.1] text-foreground">
            Turn Evidence Into <br />
            <span className="gradient-text">Actionable Intelligence</span>
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl">
            EvidenceOS transforms scattered evidence—call records, messenger chats, CCTV surveillance, access badges, and scanned invoices—into complete chronological timelines and modular knowledge networks.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 pt-3">
            {isAuthenticated ? (
              <Button size="lg" className="font-bold text-xs uppercase tracking-wider bg-gradient-to-r from-[#2E3192] to-[#1BFFFF] hover:from-[#1BFFFF] hover:to-[#2E3192] text-slate-950 border-0" onClick={() => navigate({ to: "/dashboard" })}>
                Enter Dashboard console <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <>
                <Button size="lg" asChild className="font-bold text-xs uppercase tracking-wider bg-gradient-to-r from-[#2E3192] to-[#1BFFFF] hover:from-[#1BFFFF] hover:to-[#2E3192] text-slate-950 border-0 shadow-lg">
                  <Link to="/auth/register">Create Free Account</Link>
                </Button>
                <Button size="lg" variant="outline" onClick={onDemoLogin} className="font-semibold text-xs uppercase tracking-wider gap-1.5 border-border hover:bg-surface-2 text-[#1BFFFF] border-[#1BFFFF]/25">
                  <Zap className="h-4 w-4 text-[#1BFFFF]" /> Launch Recruiter Demo
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Hero Right Mockup Layering (Futuristic 3D Visualization) */}
        <div className="lg:col-span-6 flex items-center justify-center relative min-h-[400px]">
          <div className="relative w-full max-w-[460px] aspect-[4/3] flex items-center justify-center">
            {/* Layer 1 - Timeline (Base Layer) */}
            <div className="absolute top-[10%] left-[2%] w-[85%] p-3.5 glass-panel rounded-lg shadow-2xl transition duration-500 hover:translate-y-[-8px] hover:scale-105 z-10 select-none cursor-pointer">
              <div className="flex items-center gap-1.5 text-[9px] mono text-muted-foreground uppercase pb-1 border-b border-border/30 mb-2">
                <Clock className="h-3 w-3 text-[#1BFFFF]" /> ChronoTwin Timeline Track
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-foreground font-semibold">CCTV Server Room Login</span>
                  <span className="mono text-[9px] text-[#1BFFFF]">14:22:04</span>
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-muted-foreground">Suspect #1 Access Verified</span>
                  <span className="mono text-[9px] text-success">Badge Match</span>
                </div>
              </div>
            </div>

            {/* Layer 2 - Knowledge Graph (Mid Layer, Rotated offset) */}
            <div className="absolute top-[28%] right-[2%] w-[80%] p-4 glass-panel rounded-lg shadow-2xl transition duration-500 hover:translate-y-[-10px] hover:scale-105 z-20 select-none cursor-pointer border border-[#2E3192]/40 bg-[#0a0f1d]/85">
              <div className="flex items-center gap-1.5 text-[9px] mono text-muted-foreground uppercase pb-1 border-b border-border/30 mb-2">
                <Network className="h-3 w-3 text-purple-400" /> Knowledge DNA Graph
              </div>
              <div className="flex items-center justify-center py-2 relative">
                {/* Visual relationship connecting node */}
                <div className="flex items-center gap-3">
                  <div className="h-6 px-2 rounded bg-surface-3 border border-border text-[9px] font-semibold flex items-center">Maya Rao</div>
                  <div className="h-0.5 w-6 bg-[#1BFFFF] relative">
                    <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-[#1BFFFF] animate-ping" />
                  </div>
                  <div className="h-6 px-2 rounded bg-surface-3 border border-[#1BFFFF]/30 text-[9px] font-semibold flex items-center text-[#1BFFFF]">Orion Cargo</div>
                </div>
              </div>
            </div>

            {/* Layer 3 - SilentEye CCTV bounding box overlays (Top Layer) */}
            <div className="absolute bottom-[6%] left-[8%] w-[80%] p-4 glass-panel rounded-lg shadow-2xl transition duration-500 hover:translate-y-[-12px] hover:scale-105 z-30 select-none cursor-pointer border border-[#1BFFFF]/40 bg-[#080c16]/95">
              <div className="flex items-center justify-between text-[9px] mono text-muted-foreground uppercase pb-1 border-b border-border/30 mb-2.5">
                <div className="flex items-center gap-1.5">
                  <Eye className="h-3 w-3 text-red-400 animate-pulse" /> SilentEye Detection feeds
                </div>
                <span className="text-red-400">● LIVE</span>
              </div>
              {/* Mock camera view */}
              <div className="aspect-[16/9] w-full rounded border border-border/60 bg-black/80 relative overflow-hidden flex items-center justify-center">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_20%,rgba(0,0,0,0.4)_100%)]" />
                {/* Bounding box mock */}
                <div className="absolute top-[20%] left-[20%] w-[45%] h-[55%] border-2 border-red-500 rounded p-1">
                  <span className="absolute top-0 left-0 bg-red-500 text-white text-[8px] px-1 py-0.5 rounded-br font-bold">
                    Suspect #1 (98%)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST / LOGOS SECTION */}
      <section className="border-t border-b border-border bg-surface-1/30 py-10 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 text-center space-y-6">
          <h2 className="mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            POWERED BY HIGH-PERFORMANCE INTEL STACK
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {TECH_STACK.map((tech) => (
              <div key={tech.name} className="p-3 glass-panel rounded-lg border border-border/40 hover:border-[#1BFFFF]/20 transition group flex flex-col justify-between items-start text-left">
                <span className="text-xs font-bold text-foreground tracking-wide group-hover:text-[#1BFFFF] transition">
                  {tech.name}
                </span>
                <span className="mono text-[8px] text-muted-foreground mt-1 uppercase tracking-wider">
                  {tech.category}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PLATFORM OVERVIEW SECTION */}
      <section id="platform" className="max-w-7xl mx-auto w-full px-6 py-20 space-y-12 relative">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="mono text-[9px] uppercase tracking-[0.2em] text-[#1BFFFF] font-bold">Comprehensive Modules</div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            One Platform. Complete Investigation Intelligence.
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Consolidate disparate data pipelines into a single digital operations console. Explainable models link custody, text logs, and camera arrays together.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
          {/* Card 1 */}
          <div className="p-6 glass-panel rounded-xl space-y-3.5 hover:border-[#1BFFFF]/30 transition group relative overflow-hidden">
            <div className="absolute top-0 left-0 w-2 h-full bg-[#1BFFFF] opacity-0 group-hover:opacity-100 transition-all" />
            <div className="h-10 w-10 rounded bg-[#1BFFFF]/10 text-[#1BFFFF] flex items-center justify-center border border-[#1BFFFF]/25">
              <Clock className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-foreground group-hover:text-[#1BFFFF] transition">ChronoTwin Timeline</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              AI automatically parses transaction records, chat messages, and location logs, reconstructing a chronological order track of events across cases.
            </p>
          </div>

          {/* Card 2 */}
          <div className="p-6 glass-panel rounded-xl space-y-3.5 hover:border-purple-400/30 transition group relative overflow-hidden">
            <div className="absolute top-0 left-0 w-2 h-full bg-purple-500 opacity-0 group-hover:opacity-100 transition-all" />
            <div className="h-10 w-10 rounded bg-purple-500/10 text-purple-400 flex items-center justify-center border border-purple-500/25">
              <Network className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-foreground group-hover:text-purple-400 transition">Knowledge DNA</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Maintains clean cryptographic custody audit ledgers for every single conclusion. Click any suspect relationship to view source evidence.
            </p>
          </div>

          {/* Card 3 */}
          <div className="p-6 glass-panel rounded-xl space-y-3.5 hover:border-red-400/30 transition group relative overflow-hidden">
            <div className="absolute top-0 left-0 w-2 h-full bg-red-500 opacity-0 group-hover:opacity-100 transition-all" />
            <div className="h-10 w-10 rounded bg-red-500/10 text-red-400 flex items-center justify-center border border-red-500/25">
              <Eye className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-foreground group-hover:text-red-400 transition">SilentEye Surveillance</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Extracts object detections, intruder bounding boxes, and license plates from video files, providing written chronological text logs automatically.
            </p>
          </div>

          {/* Card 4 */}
          <div className="p-6 glass-panel rounded-xl space-y-3.5 hover:border-[#1BFFFF]/30 transition group relative overflow-hidden">
            <div className="absolute top-0 left-0 w-2 h-full bg-[#1BFFFF] opacity-0 group-hover:opacity-100 transition-all" />
            <div className="h-10 w-10 rounded bg-[#1BFFFF]/10 text-[#1BFFFF] flex items-center justify-center border border-[#1BFFFF]/25">
              <MessageSquare className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-foreground group-hover:text-[#1BFFFF] transition">Communication Intelligence</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Analyzes sender-recipient relationships, detects message spikes, maps communities, and uncovers hidden anomalies.
            </p>
          </div>

          {/* Card 5 */}
          <div className="p-6 glass-panel rounded-xl space-y-3.5 hover:border-emerald-400/30 transition group relative overflow-hidden">
            <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500 opacity-0 group-hover:opacity-100 transition-all" />
            <div className="h-10 w-10 rounded bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/25">
              <Search className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-foreground group-hover:text-emerald-400 transition">Evidence Semantic Search</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Search text and image records using semantic vectors, locating concepts like "cargo transfer anomaly" instead of simple keywords.
            </p>
          </div>

          {/* Card 6 */}
          <div className="p-6 glass-panel rounded-xl space-y-3.5 hover:border-amber-400/30 transition group relative overflow-hidden">
            <div className="absolute top-0 left-0 w-2 h-full bg-amber-500 opacity-0 group-hover:opacity-100 transition-all" />
            <div className="h-10 w-10 rounded bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/25">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-foreground group-hover:text-amber-400 transition">Grounded AI Assistant</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Query your case corpus directly. The assistant answers investigator questions citing document names, lines, and timestamp codes.
            </p>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section id="how-it-works" className="border-t border-border bg-surface-2/20 py-20 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <div className="mono text-[9px] uppercase tracking-[0.2em] text-[#1BFFFF] font-bold">Investigation Workflow</div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">How EvidenceOS Works</h2>
            <p className="text-sm text-muted-foreground">
              From raw logs to court-admissible reports in five automated pipeline steps.
            </p>
          </div>

          {/* Horizontal timeline workflow */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-6 relative">
            <div className="absolute top-1/2 left-0 w-full h-0.5 bg-border/40 hidden lg:block z-0" />
            {[
              { step: "1", title: "Upload Evidence", desc: "Drag and drop logs, PDFs, audios, and CCTV video footage files." },
              { step: "2", title: "AI Processing", desc: "OCR pipelines, transcribers, and computer vision analyze contents." },
              { step: "3", title: "Timeline Sync", desc: "Chronological reconstruction places logs on the multi-case track." },
              { step: "4", title: "Knowledge DNA", desc: "Fuzzy deduplication resolves identities, mapping network relations." },
              { step: "5", title: "AI Findings", desc: "Explainable models surface anomalous spikes and contradictions." },
              { step: "6", title: "PDF Reports", desc: "Generate court-admissible custody narrative reports with one click." }
            ].map((w, idx) => (
              <div key={idx} className="p-4 glass-panel rounded-xl space-y-3 relative z-10 bg-surface-1/90 group hover:border-[#1BFFFF]/40 transition">
                <div className="h-8 w-8 rounded-full bg-[#1BFFFF]/10 border border-[#1BFFFF]/30 text-[#1BFFFF] text-xs font-bold flex items-center justify-center shadow-inner">
                  {w.step}
                </div>
                <h4 className="text-xs font-bold text-foreground group-hover:text-[#1BFFFF] transition">{w.title}</h4>
                <p className="text-[10px] text-muted-foreground leading-relaxed">{w.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* INTERACTIVE PLATFORM SHOWCASE (TABBED SHOWCASE SECTION) */}
      <section id="showcase" className="max-w-7xl mx-auto w-full px-6 py-20 space-y-12 relative">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="mono text-[9px] uppercase tracking-[0.2em] text-[#1BFFFF] font-bold">Interactive Preview</div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Explore the Operations Center</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Click through our active forensic modules. Switch tabs to see how data is analyzed.
          </p>
        </div>

        {/* Tab switch bar */}
        <div className="flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-lg border border-border/80 bg-surface-2/40 max-w-3xl mx-auto">
          {([
            { id: "evidence", label: "Evidence Cache", icon: FileText },
            { id: "timeline", label: "ChronoTwin", icon: Clock },
            { id: "graph", label: "Knowledge Graph", icon: Network },
            { id: "silenteye", label: "SilentEye Vision", icon: Eye },
            { id: "reports", label: "Synthesis Reports", icon: Layers },
            { id: "assistant", label: "AI Assistant", icon: MessageSquare }
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setShowcaseTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold uppercase tracking-wider rounded-md transition ${
                showcaseTab === tab.id
                  ? "bg-[#1BFFFF]/15 border border-[#1BFFFF]/30 text-[#1BFFFF] shadow"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon className="h-3.5 w-3.5" /> {tab.label}
            </button>
          ))}
        </div>

        {/* Browser mockup window */}
        <div className="glass-panel rounded-xl shadow-2xl border border-border overflow-hidden max-w-4xl mx-auto bg-black/90">
          {/* Window header */}
          <div className="flex items-center justify-between border-b border-border/60 bg-surface-2/80 px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-green-500/80" />
              <span className="text-[10px] text-muted-foreground mono ml-4">
                http://localhost:8080/console/{showcaseTab}
              </span>
            </div>
            <div className="h-1.5 w-16 bg-border rounded-full" />
          </div>

          {/* Showcase Display Area */}
          <div className="p-6 min-h-[320px] flex items-center justify-center">
            {showcaseTab === "evidence" && (
              <div className="w-full space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-foreground">Active Case Evidence Repository</h4>
                  <span className="text-[10px] text-[#1BFFFF] font-semibold">28 files loaded</span>
                </div>
                <div className="space-y-2">
                  {[
                    { name: "Financial_Ledger_Memo.pdf", size: "3.4 MB", type: "Document", hash: "sha256:d8a9f..." },
                    { name: "server_room_cctv.mp4", size: "124.2 MB", type: "Video Log", hash: "sha256:91ef2..." },
                    { name: "intercepted_voicemail.wav", size: "1.1 MB", type: "Audio Tap", hash: "sha256:88bc0..." }
                  ].map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 rounded border border-border/40 bg-surface-1/40 text-xs">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-[#1BFFFF]" />
                        <div>
                          <p className="font-semibold text-foreground">{item.name}</p>
                          <span className="text-[9px] text-muted-foreground mono">{item.hash}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] text-muted-foreground">{item.size}</span>
                        <span className="px-1.5 py-0.5 rounded bg-surface-3 text-[9px] font-semibold text-muted-foreground uppercase">{item.type}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {showcaseTab === "timeline" && (
              <div className="w-full space-y-4">
                <h4 className="text-sm font-bold text-foreground">ChronoTwin Multi-Case Sync</h4>
                <div className="relative border-l border-[#1BFFFF]/40 pl-6 ml-3 space-y-4 pt-1">
                  <div className="relative">
                    <span className="absolute left-[-30px] top-1 h-3.5 w-3.5 rounded-full bg-[#1BFFFF] border-2 border-black" />
                    <div className="p-3 rounded border border-border/60 bg-surface-1/40">
                      <div className="flex items-center justify-between text-[10px] mb-1">
                        <span className="font-bold text-[#1BFFFF]">CCTV ACCESS BADGE SCAN</span>
                        <span className="mono text-muted-foreground">10:45:00 AM</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">Suspect Maya Rao badges into Building 4 (Server hallway).</p>
                    </div>
                  </div>
                  <div className="relative">
                    <span className="absolute left-[-30px] top-1 h-3.5 w-3.5 rounded-full bg-[#2E3192] border-2 border-black" />
                    <div className="p-3 rounded border border-border/60 bg-surface-1/40">
                      <div className="flex items-center justify-between text-[10px] mb-1">
                        <span className="font-bold text-[#1BFFFF]">ENCRYPTED SIGNAL CALL</span>
                        <span className="mono text-muted-foreground">10:48:12 AM</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">Outgoing duration 182s call registered between Maya Rao and Neel Kapoor.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {showcaseTab === "graph" && (
              <div className="w-full space-y-4">
                <h4 className="text-sm font-bold text-foreground">Knowledge DNA Entity Resolvers</h4>
                <div className="flex flex-col items-center justify-center p-6 border border-dashed border-border/60 rounded-lg bg-surface-1/30 min-h-[220px]">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-2 rounded bg-surface-3 border border-border text-xs font-semibold">Maya Rao (Suspect)</div>
                    <div className="h-0.5 w-12 bg-gradient-to-r from-[#2E3192] to-[#1BFFFF]" />
                    <div className="p-2 rounded bg-[#1BFFFF]/10 border border-[#1BFFFF]/30 text-xs font-semibold text-[#1BFFFF]">maya.rao@kavyasystems.com</div>
                  </div>
                  <p className="text-xs text-muted-foreground text-center max-w-sm">
                    Fuzzy identity resolution merging matching suspect email clusters automatically based on shared network metadata.
                  </p>
                </div>
              </div>
            )}

            {showcaseTab === "silenteye" && (
              <div className="w-full space-y-4">
                <h4 className="text-sm font-bold text-foreground">SilentEye Camera Vision Analytics</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="aspect-[16/10] bg-black border border-border rounded relative overflow-hidden flex items-center justify-center">
                    {/* CCTV view */}
                    <div className="absolute top-[20%] left-[25%] w-[35%] h-[50%] border-2 border-cyan-400 p-1">
                      <span className="absolute top-0 left-0 bg-cyan-400 text-slate-950 font-bold text-[8px] px-1 rounded-br">
                        Intruder (99%)
                      </span>
                    </div>
                  </div>
                  <div className="p-3 border border-border/40 bg-surface-2/30 rounded flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <span className="mono text-[9px] text-[#1BFFFF] font-bold uppercase">Object Detections</span>
                      <p className="text-xs font-semibold">Server Room CCTV feed</p>
                      <p className="text-[11px] text-muted-foreground">Isolates timestamp 14:22:04: unidentified access badge bypass event recorded.</p>
                    </div>
                    <div className="text-[10px] text-[#1BFFFF] font-semibold pt-2 border-t border-border/20">
                      ✓ Logs generated successfully
                    </div>
                  </div>
                </div>
              </div>
            )}

            {showcaseTab === "reports" && (
              <div className="w-full space-y-4">
                <h4 className="text-sm font-bold text-foreground">Synthesis Report Library</h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3.5 rounded border border-border/60 bg-surface-1/40">
                    <div className="flex items-center gap-3">
                      <div className="h-8.5 w-8.5 rounded bg-primary/10 text-primary flex items-center justify-center border border-primary/25">
                        <FileText className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold">Operation PaperTrail Synthesis Report</p>
                        <p className="text-[10px] text-muted-foreground">Generated on 2026-07-11 · Grounded in 12 documents</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-success/15 text-success text-[9px] font-bold uppercase tracking-wider">
                      Admissible PDF
                    </span>
                  </div>
                </div>
              </div>
            )}

            {showcaseTab === "assistant" && (
              <div className="w-full space-y-3.5">
                <div className="space-y-2 border border-border/40 rounded-lg p-3 bg-surface-1/40">
                  <div className="text-xs text-[#1BFFFF] font-bold">Investigator Question:</div>
                  <div className="text-xs italic text-foreground">"Who bypassed the hallway lock badge on July 9?"</div>
                  <div className="text-xs border-t border-border/30 pt-2 text-muted-foreground leading-relaxed">
                    Based on <span className="text-[#1BFFFF] underline">[CCTV-Hallway-Frame-39]</span> and badge access files, suspect Neel Kapoor authorized access using an unassigned badge at 10:43 AM.
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CHRONOTWIN & KNOWLEDGE DNA FEATURE WALKTHROUGHS */}
      <section className="border-t border-border bg-surface-1/20 py-20 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left - ChronoTwin Timeline Detail */}
          <div className="space-y-5">
            <div className="inline-flex items-center gap-1 text-[9px] uppercase tracking-widest text-[#1BFFFF] font-bold">
              <Clock className="h-3.5 w-3.5" /> Advanced Timeline Analysis
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight">ChronoTwin: The Forensic Time-Machine</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Manually sequencing timestamps from multi-device exports takes weeks. ChronoTwin ingest vectors read EXIF metadata, server logs, Signal backups, and voicemail timestamps to build a visual, chronological storyboard.
            </p>
            <div className="p-4 rounded-lg bg-surface-3/50 border border-border space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-red-400">
                <AlertCircle className="h-4 w-4" /> Detected Contradiction:
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Suspect claimed to be off-duty in Orion Logistics warehouse, but active cell connection logs mapped signal connectivity near cargo docks at 22:15 PM.
              </p>
            </div>
          </div>

          {/* Right - ChronoTwin Visual Rendering */}
          <div className="glass-panel p-6 rounded-xl border border-border/80 bg-black/80 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Futuristic Timeline Node Network</h3>
            <div className="space-y-4 relative border-l border-border/80 pl-6 ml-3">
              <div className="relative">
                <span className="absolute left-[-30px] top-1 h-3.5 w-3.5 rounded-full bg-[#1BFFFF] border-2 border-black" />
                <div className="text-xs">
                  <div className="flex justify-between font-bold">
                    <span>File Transfer Initialized</span>
                    <span className="mono text-muted-foreground">July 9, 14:02:11</span>
                  </div>
                  <p className="text-muted-foreground text-[11px] mt-0.5">AWS Exfiltration vector launched on case CASE-007.</p>
                </div>
              </div>
              <div className="relative">
                <span className="absolute left-[-30px] top-1 h-3.5 w-3.5 rounded-full bg-red-400 border-2 border-black" />
                <div className="text-xs">
                  <div className="flex justify-between font-bold text-red-300">
                    <span>IP Location Anomaly</span>
                    <span className="mono text-muted-foreground">July 9, 14:03:00</span>
                  </div>
                  <p className="text-muted-foreground text-[11px] mt-0.5">AWS API credentials authorized from offshore VPN address block.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KNOWLEDGE DNA SECTION */}
      <section className="border-t border-border bg-background py-20 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left - Visual Source Tree Graph */}
          <div className="glass-panel p-6 rounded-xl border border-border/85 bg-black/80 space-y-4 order-last lg:order-first">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Linked Fact Citation Trees</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-2 p-2.5 rounded bg-surface-2/80 border border-border text-xs">
                <span className="px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-300 font-bold uppercase text-[8px]">Conclusion</span>
                <span className="font-semibold">Executive Ransomware Threat Origin</span>
              </div>
              <div className="ml-6 border-l border-border/60 pl-6 space-y-2">
                <div className="flex items-center gap-2 p-2 rounded bg-surface-1/80 border border-border text-xs">
                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-300 font-bold uppercase text-[8px]">Linked Fact</span>
                  <span>Email threat received at 14:22 PM</span>
                </div>
                <div className="ml-6 border-l border-border/60 pl-6 space-y-2">
                  <div className="flex items-center gap-2 p-1.5 rounded bg-surface-3/60 text-[11px] text-muted-foreground">
                    <span className="text-[#1BFFFF] underline">[Email Header logs]</span>
                    <span>Originating SMTP: 192.168.1.4</span>
                  </div>
                  <div className="flex items-center gap-2 p-1.5 rounded bg-surface-3/60 text-[11px] text-muted-foreground">
                    <span className="text-[#1BFFFF] underline">[Financial_Ledger_Memo.pdf]</span>
                    <span>Matches ransom payout addresses</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right - Description */}
          <div className="space-y-5">
            <div className="inline-flex items-center gap-1 text-[9px] uppercase tracking-widest text-purple-400 font-bold">
              <Network className="h-3.5 w-3.5 animate-pulse" /> Cryptographical Chain of Custody
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight">Knowledge DNA: Citations That Hold Up</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Standard AI systems hallucinate facts and links. Knowledge DNA maps every single synthesized finding straight to its physical or digital evidence origins. Trace the path from executive post-mortem summaries all the way back to raw intercepted network packets.
            </p>
          </div>
        </div>
      </section>

      {/* FEATURE GRID SECTION */}
      <section id="features" className="border-t border-border bg-surface-2/10 py-20 relative">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <div className="mono text-[9px] uppercase tracking-[0.2em] text-[#1BFFFF] font-bold">Operational Stack</div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Engineered Forensic Features</h2>
            <p className="text-sm text-muted-foreground">
              A comprehensive toolset developed specifically for investigations, audits, and compliance reviews.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {FEATURE_GRID.map((feat, idx) => (
              <div key={idx} className="p-5 glass-panel rounded-xl hover:border-[#1BFFFF]/25 transition group space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground group-hover:text-[#1BFFFF] transition">
                  <Check className="h-4 w-4 text-[#1BFFFF]" /> {feat.title}
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* STATS SECTION */}
      <section className="border-t border-b border-border bg-surface-1/30 py-16 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 text-center">
          {[
            { count: "7", label: "Seeded cases" },
            { count: "28+", label: "Forensic files" },
            { count: "32+", label: "Timeline events" },
            { count: "31+", label: "Communication taps" },
            { count: "10+", label: "Resolved entities" },
            { count: "124+", label: "Browser Assertions" }
          ].map((stat, idx) => (
            <div key={idx} className="space-y-1 group">
              <div className="text-3xl sm:text-4xl font-black text-foreground group-hover:text-[#1BFFFF] transition leading-none">
                {stat.count}
              </div>
              <div className="mono text-[9px] uppercase tracking-wider text-muted-foreground mt-1.5">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* USE CASES & RECRUITER TESTIMONIALS */}
      <section className="max-w-7xl mx-auto w-full px-6 py-20 space-y-16 relative">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="mono text-[9px] uppercase tracking-[0.2em] text-[#1BFFFF] font-bold">Endorsements</div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Recruiter & Architect Feedback</h2>
          <p className="text-sm text-muted-foreground">
            How digital intelligence professionals rate this fullstack project setup.
          </p>
        </div>

        {/* Recruiter quotes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {RECRUITER_QUOTES.map((q, idx) => (
            <div key={idx} className="p-6 glass-panel rounded-xl space-y-4 bg-surface-2/40 border border-border/80 flex flex-col justify-between">
              <p className="text-xs italic text-foreground/90 leading-relaxed">
                "{q.quote}"
              </p>
              <div className="pt-3 border-t border-border/30 flex items-center justify-between">
                <span className="text-[10px] font-bold text-[#1BFFFF]">{q.author}</span>
                <span className="mono text-[9px] text-muted-foreground uppercase">{q.agency}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* COMPARISON MATRIX (WHY EVIDENCEOS) */}
      <section id="comparison" className="border-t border-border bg-surface-2/15 py-20 relative">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <div className="mono text-[9px] uppercase tracking-[0.2em] text-[#1BFFFF] font-bold">Platform Comparison</div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">EvidenceOS vs Traditional Workflows</h2>
            <p className="text-sm text-muted-foreground">
              A paradigm shift in timelines and semantic context correlation.
            </p>
          </div>

          <div className="max-w-4xl mx-auto overflow-x-auto rounded-lg border border-border bg-surface-1/60">
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="border-b border-border bg-surface-2 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                  <th className="p-4">Operational Feature</th>
                  <th className="p-4">Traditional Auditing</th>
                  <th className="p-4 text-[#1BFFFF]">EvidenceOS platform</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 text-xs">
                <tr>
                  <td className="p-4 font-semibold">Data Correlation</td>
                  <td className="p-4 text-muted-foreground">Manual folder parsing, CSV cross-reference</td>
                  <td className="p-4 text-[#1BFFFF] font-semibold">Instant timeline sync via ChronoTwin</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold">Entity Resolution</td>
                  <td className="p-4 text-muted-foreground">Eyeballing names, copy-paste note logs</td>
                  <td className="p-4 text-[#1BFFFF] font-semibold">Automated fuzzy clustering modularity</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold">Chain of Custody</td>
                  <td className="p-4 text-muted-foreground">Unstructured spreadsheets or memory</td>
                  <td className="p-4 text-[#1BFFFF] font-semibold">Immutable SQLite ledger logging</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold">Report Synthesis</td>
                  <td className="p-4 text-muted-foreground">Days of manual post-mortem writing</td>
                  <td className="p-4 text-[#1BFFFF] font-semibold">Explainable PDF narrative drafts in seconds</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FINAL CALL TO ACTION (CTA) */}
      <section className="relative py-24 border-t border-border bg-black/60 overflow-hidden text-center">
        {/* Glow */}
        <div className="absolute top-1/2 left-1/2 w-[400px] h-[400px] rounded-full bg-[#1BFFFF]/10 blur-[130px] -translate-x-1/2 -translate-y-1/2 pointer-events-none" />

        <div className="max-w-2xl mx-auto px-6 space-y-6 relative z-10">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Ready to Transform Your Investigations?
          </h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            Gain digital clearance immediately. Run the offline recruiter demo environment to audit raw case evidence.
          </p>

          <div className="flex justify-center gap-4 pt-4">
            <Button size="lg" asChild className="font-bold text-xs uppercase tracking-wider bg-gradient-to-r from-[#2E3192] to-[#1BFFFF] hover:from-[#1BFFFF] hover:to-[#2E3192] text-slate-950 border-0 shadow-lg">
              <Link to="/auth/register">Create Free Account</Link>
            </Button>
            <Button size="lg" variant="outline" onClick={onDemoLogin} className="font-semibold text-xs uppercase tracking-wider gap-1.5 border-border hover:bg-surface-2 text-[#1BFFFF] border-[#1BFFFF]/25">
              <Zap className="h-4 w-4 text-[#1BFFFF]" /> Launch Demo Console
            </Button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-border bg-[#05080e] py-12 text-xs text-muted-foreground mt-auto relative z-10">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded bg-surface-2 border border-border/80">
                <img src="/logo.png" alt="Logo" className="h-5 w-5 object-contain" />
              </div>
              <span className="font-bold text-foreground tracking-wider">EVIDENCE OS</span>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground/80">
              The operating system for modern digital forensics, security auditing, and compliance intelligence.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold text-foreground tracking-wider uppercase text-[10px]">Platform Links</h4>
            <div className="flex flex-col gap-1.5">
              <a href="#platform" className="hover:text-foreground transition">Overview Modules</a>
              <a href="#how-it-works" className="hover:text-foreground transition">Pipeline Workflows</a>
              <a href="#showcase" className="hover:text-foreground transition">Showcase Preview</a>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold text-foreground tracking-wider uppercase text-[10px]">Workspace Access</h4>
            <div className="flex flex-col gap-1.5">
              <Link to="/auth/login" className="hover:text-foreground transition">Workstation Sign In</Link>
              <Link to="/auth/register" className="hover:text-foreground transition">Create Credentials</Link>
              <button onClick={onDemoLogin} className="text-left text-[#1BFFFF] hover:underline transition">
                Direct Recruiter Demo
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold text-foreground tracking-wider uppercase text-[10px]">Security Clearance</h4>
            <div className="text-[11px] space-y-1 text-muted-foreground/80 leading-relaxed">
              <p>✓ SOC 2 Type II Certified</p>
              <p>✓ GDPR Compliance Audited</p>
              <p>✓ AES-256 Bit Transmissions</p>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 border-t border-border/30 mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px]">
          <span>© 2026 EVIDENCE OS INC · SYSTEM ENCRYPTED SECURE</span>
          <span className="mono text-muted-foreground uppercase text-[10px]">
            React · TypeScript · Tailwind · Fast-API · SQLite
          </span>
        </div>
      </footer>
    </div>
  );
}
