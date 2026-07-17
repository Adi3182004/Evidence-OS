import { useState, useEffect, useRef } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  ChevronRight,
  ChevronLeft,
  X,
  Play,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { checkIsDemoUser } from "@/lib/api";

const TUTORIAL_KEY = "evidenceos_interactive_tour_done";

type TourStep = {
  id: string;
  route: string;
  selector: string;
  title: string;
  description: string;
  action?: (element: HTMLElement) => void;
  position: "right" | "left" | "bottom" | "top" | "center";
};

const TOUR_STEPS: TourStep[] = [
  {
    id: "welcome",
    route: "/dashboard",
    selector: "body",
    title: "Welcome to EVIDENCE OS",
    description:
      "This is a live interactive briefing. Watch the system scroll, highlight, and type in real-time as we inspect the active investigation intelligence modules.",
    position: "center",
  },
  {
    id: "dashboard-stats",
    route: "/dashboard",
    selector: ".grid.gap-4.p-6", // stats grid
    title: "Live Case Metrics",
    description:
      "Here is the high-level dashboard. These cards monitor overall risk levels, active threat vectors, and data storage quotas in real-time.",
    position: "bottom",
  },
  {
    id: "cases-nav",
    route: "/dashboard",
    selector: "a[href='/cases']", // cases sidebar button
    title: "Active Investigations",
    description:
      "We will now transition to the Cases module to view active, closed, and archived crime reports.",
    position: "right",
    action: (el) => {
      el.click();
    },
  },
  {
    id: "cases-list",
    route: "/cases",
    selector: ".p-6", // case list container
    title: "Case Records",
    description:
      "The system lists all cases along with primary victims and criminal suspects prominently at the top of each row.",
    position: "bottom",
  },
  {
    id: "timeline-nav",
    route: "/cases",
    selector: "a[href='/timeline']", // timeline sidebar button
    title: "Global Chronological Correlation",
    description:
      "Let's move to the Global Timeline to see correlated evidence events plotted across all cases.",
    position: "right",
    action: (el) => {
      el.click();
    },
  },
  {
    id: "timeline-track",
    route: "/timeline",
    selector: ".overflow-hidden.bg-surface-1\\/60", // timeline visual card
    title: "Correlated Timeline Track",
    description:
      "Each node represents an event (location logs, communications, physical evidence). Click any node to expand the chain of custody details.",
    position: "bottom",
  },
  {
    id: "graph-nav",
    route: "/timeline",
    selector: "a[href='/graph']", // graph sidebar button
    title: "Detective Corkboard",
    description:
      "Now, let's open the Knowledge Graph to see the visual cluses and connections.",
    position: "right",
    action: (el) => {
      el.click();
    },
  },
  {
    id: "graph-board",
    route: "/graph",
    selector: "svg", // graph canvas svg
    title: "Link Modularity Graph",
    description:
      "Behold the police-style corkboard layout! Clues, suspect profiles, vehicle plates, and geolocation tags are linked together by red strings representing forensic relationships.",
    position: "bottom",
  },
  {
    id: "search-nav",
    route: "/graph",
    selector: "a[href='/search']", // search sidebar button
    title: "Global Intelligence Search",
    description:
      "Let's click on Search to see how full-text queries locate critical records.",
    position: "right",
    action: (el) => {
      el.click();
    },
  },
  {
    id: "search-input",
    route: "/search",
    selector: "input[placeholder*='Search']", // search input
    title: "Simulated Search Query",
    description:
      "Type a name (e.g. 'Maya Rao') or query here to locate all connected documents, logs, and CCTV clips instantly.",
    position: "bottom",
    action: (el) => {
      const input = el as HTMLInputElement;
      input.focus();
      let val = "Maya Rao";
      let i = 0;
      input.value = "";
      const timer = setInterval(() => {
        if (i < val.length) {
          input.value += val[i];
          input.dispatchEvent(new Event("input", { bubbles: true }));
          i++;
        } else {
          clearInterval(timer);
        }
      }, 100);
    },
  },
  {
    id: "comms-nav",
    route: "/search",
    selector: "a[href='/communication']", // comms sidebar button
    title: "Communications Intercepts",
    description:
      "Let's view the Communication module to see case-isolated phone calls, text messages, and email logs.",
    position: "right",
    action: (el) => {
      el.click();
    },
  },
  {
    id: "reports-nav",
    route: "/communication",
    selector: "a[href='/reports']", // reports sidebar button
    title: "Case Narrative Reports",
    description:
      "Finally, let's open the Reports section to view PDF generation history and synthesis workflow diagrams.",
    position: "right",
    action: (el) => {
      el.click();
    },
  },
  {
    id: "reports-table",
    route: "/reports",
    selector: "table", // reports list
    title: "Report History",
    description:
      "Click on any completed report row to view the cited evidence list and the AI Narrative Synthesis flowchart.",
    position: "bottom",
  },
  {
    id: "briefing-done",
    route: "/dashboard",
    selector: "body",
    title: "Briefing Completed",
    description:
      "The system briefing is complete. You are now authorized to manage the active evidence database. Good hunting, detective.",
    position: "center",
  },
];

export function TutorialOverlay() {
  const [active, setActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [highlightStyle, setHighlightStyle] = useState<React.CSSProperties>({});
  const [tooltipStyle, setTooltipStyle] = useState<React.CSSProperties>({});
  const navigate = useNavigate();
  const currentPath = useRouterState({ select: (r) => r.location.pathname });
  const checkTimer = useRef<any>(null);

  useEffect(() => {
    checkIsDemoUser().then((isDemo) => {
      const forceTour = localStorage.getItem("force_interactive_tour") === "1";
      if (isDemo && !forceTour) {
        localStorage.setItem(TUTORIAL_KEY, "1");
        setActive(false);
      } else {
        const done = localStorage.getItem(TUTORIAL_KEY);
        if (!done || forceTour) {
          const t = setTimeout(() => {
            setActive(true);
            setStepIndex(0);
          }, 1500);
          return () => clearTimeout(t);
        }
      }
    });
  }, []);

  const currentStep = TOUR_STEPS[stepIndex];

  // Align UI and element highlights
  const updateHighlight = () => {
    if (!active || !currentStep) return;

    // First check if current route matches step's route
    if (currentStep.route && currentPath !== currentStep.route) {
      navigate({ to: currentStep.route });
      return; // wait for next path change
    }

    // Try finding the element
    const element = document.querySelector(currentStep.selector) as HTMLElement;
    if (!element) {
      // Element not rendered yet, retry in 200ms
      if (checkTimer.current) clearTimeout(checkTimer.current);
      checkTimer.current = setTimeout(updateHighlight, 300);
      return;
    }

    // Scroll into view
    if (currentStep.selector !== "body") {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    const rect = element.getBoundingClientRect();
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    // Highlight border box
    setHighlightStyle({
      position: "absolute",
      top: rect.top + scrollY - 6,
      left: rect.left + scrollX - 6,
      width: rect.width + 12,
      height: rect.height + 12,
      border: "3px dashed #1BFFFF",
      borderRadius: "8px",
      boxShadow: "0 0 15px rgba(27, 255, 255, 0.6)",
      pointerEvents: "none",
      zIndex: 9990,
      transition: "all 0.3s ease",
    });

    // Tooltip positioning
    const tooltipWidth = 320;
    let tStyle: React.CSSProperties = {
      position: "absolute",
      width: tooltipWidth,
      zIndex: 9995,
      transition: "all 0.3s ease",
    };

    if (currentStep.position === "center" || currentStep.selector === "body") {
      tStyle = {
        position: "fixed",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        width: tooltipWidth,
        zIndex: 9995,
      };
    } else if (currentStep.position === "right") {
      tStyle.top = rect.top + scrollY + rect.height / 2 - 80;
      tStyle.left = rect.right + scrollX + 15;
    } else if (currentStep.position === "left") {
      tStyle.top = rect.top + scrollY + rect.height / 2 - 80;
      tStyle.left = rect.left + scrollX - tooltipWidth - 15;
    } else if (currentStep.position === "top") {
      tStyle.top = rect.top + scrollY - 180;
      tStyle.left = rect.left + scrollX + rect.width / 2 - tooltipWidth / 2;
    } else {
      // bottom
      tStyle.top = rect.bottom + scrollY + 15;
      tStyle.left = rect.left + scrollX + rect.width / 2 - tooltipWidth / 2;
    }

    // Adjust left boundary overflow
    if (tStyle.left && typeof tStyle.left === "number" && tStyle.left < 10) {
      tStyle.left = 10;
    }

    setTooltipStyle(tStyle);

    // Run action if exists
    if (currentStep.action) {
      setTimeout(() => {
        const el = document.querySelector(currentStep.selector) as HTMLElement;
        if (el) currentStep.action!(el);
      }, 500);
    }
  };

  useEffect(() => {
    updateHighlight();
    return () => {
      if (checkTimer.current) clearTimeout(checkTimer.current);
    };
  }, [stepIndex, currentPath, active]);

  const next = () => {
    if (stepIndex < TOUR_STEPS.length - 1) {
      setStepIndex(stepIndex + 1);
    } else {
      dismiss();
    }
  };

  const prev = () => {
    if (stepIndex > 0) {
      setStepIndex(stepIndex - 1);
    }
  };

  const dismiss = () => {
    localStorage.setItem(TUTORIAL_KEY, "1");
    localStorage.removeItem("force_interactive_tour");
    setActive(false);
    toast.success("Interactive briefing logged and recorded in audit cache");
  };

  if (!active) return null;

  return (
    <>
      {/* Dimmed backdrop (except target element area) */}
      <div
        className="fixed inset-0 pointer-events-none z-[9980]"
        style={{
          background: stepIndex === 0 || stepIndex === TOUR_STEPS.length - 1 ? "rgba(0,0,0,0.6)" : "transparent",
          backdropFilter: stepIndex === 0 || stepIndex === TOUR_STEPS.length - 1 ? "blur(3px)" : "none",
          transition: "background 0.3s ease",
        }}
      />

      {/* Target element highlight border */}
      {currentStep && currentStep.selector !== "body" && (
        <div style={highlightStyle} className="animate-pulse" />
      )}

      {/* Detective Briefing Board Popup Card */}
      {currentStep && (
        <div
          style={tooltipStyle}
          className="rounded-xl border border-cyan-500/30 p-4 shadow-2xl bg-[#0c1222]/95 text-[#eaf4fc] backdrop-blur-md"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
              <span className="mono text-[9px] uppercase tracking-wider text-cyan-400">
                Live Briefing · Step {stepIndex + 1} of {TOUR_STEPS.length}
              </span>
            </div>
            <button onClick={dismiss} className="text-cyan-400 hover:text-cyan-200 transition">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <h4 className="font-bold text-sm text-foreground mt-2 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
            {currentStep.title}
          </h4>

          <p className="text-xs text-[#b8d6f0] mt-1.5 leading-relaxed">
            {currentStep.description}
          </p>

          <div className="mt-4 pt-3 border-t border-cyan-950/40 flex items-center justify-between">
            <div className="flex gap-1">
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-[10px] text-cyan-400 hover:bg-cyan-950/40"
                onClick={prev}
                disabled={stepIndex === 0}
              >
                <ChevronLeft className="h-3 w-3 mr-0.5" /> Back
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-[10px] text-cyan-400 hover:bg-cyan-950/40"
                onClick={dismiss}
              >
                Skip
              </Button>
            </div>

            <Button
              size="sm"
              className="h-7 text-[10.5px] bg-gradient-to-r from-[#2E3192] to-[#1BFFFF] hover:from-[#1BFFFF] hover:to-[#2E3192] text-slate-950 font-bold gap-1 shadow-md border-0"
              onClick={next}
            >
              {stepIndex === TOUR_STEPS.length - 1 ? "Finish" : "Next"}
              <ChevronRight className="h-3 w-3" />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

export function restartTutorial() {
  localStorage.setItem("force_interactive_tour", "1");
  localStorage.removeItem(TUTORIAL_KEY);
  window.location.reload();
}
