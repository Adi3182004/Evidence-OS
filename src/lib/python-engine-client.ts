import { supabase } from "@/integrations/supabase/client";

const PYTHON_ENGINE_URL = import.meta.env.VITE_PYTHON_ENGINE_URL || "http://localhost:8000";

interface RequestOptions extends RequestInit {
  timeoutMs?: number;
}

// Unified return types for Python engine API
export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  environment: string;
  timestamp: string;
  python_version: string;
  features: Record<string, boolean>;
}

export interface TimelineAnalysisResponse {
  case_id: string;
  gap_count: number;
  contradiction_count: number;
  sequence_count: number;
}

export interface EntitySignal {
  type: string;
  reason?: string;
  value?: unknown;
}

export interface EntityConflict {
  type: string;
  description?: string;
}

export interface EntityCandidate {
  id: string;
  case_id: string;
  entity_a_id: string;
  entity_a_kind: string;
  entity_a_label: string;
  entity_b_id: string;
  entity_b_kind: string;
  entity_b_label: string;
  match_score: number;
  signals: EntitySignal[];
  conflicts: EntityConflict[];
  decision: "pending" | "merged" | "rejected";
  decided_by?: string | null;
  decided_at?: string | null;
  created_at: string;
}

export interface EntityResolutionResponse {
  case_id: string;
  candidate_count: number;
  candidates: EntityCandidate[];
}

export interface CommunicationAnalysisResponse {
  case_id: string;
  message_count: number;
  unique_senders: number;
  channels: Record<string, number>;
  top_communicators: Array<{ sender: string; count: number }>;
  spikes: Array<{
    sender?: string;
    date: string;
    count: number;
    z_score: number;
    severity: "low" | "medium" | "high" | "critical";
  }>;
  silence_periods: Array<Record<string, unknown>>;
  key_relationships: Array<Record<string, unknown>>;
  community_count: number;
  communities: Array<string[]>;
}

export interface EvidenceIntegrityResponse {
  evidence_id: string;
  status: "verified" | "failed" | "error";
  stored_hash: string | null;
  computed_hash: string | null;
  timestamp: string;
  custody_event_id?: string;
}

export interface RecommendationItem {
  id: string;
  case_id: string;
  kind: string;
  title: string;
  description: string;
  confidence: number;
  severity: "low" | "medium" | "high" | "critical";
  meta: Record<string, unknown>;
  created_at: string;
}

export type RecommendationsResponse = RecommendationItem[];

export interface InvestigationRunResponse {
  case_id: string;
  started_time: string;
  completed_time: string;
  stages: string[];
  trace: {
    evidence_processed: number;
    events_analyzed: number;
    gaps_detected: number;
    contradictions_detected: number;
    fused_clusters: number;
    findings_generated: number;
  };
  findings: Array<{
    id: string;
    case_id: string;
    kind: string;
    title: string;
    description: string;
    confidence: number;
    severity: string;
    evidence_ids: string[];
    meta: Record<string, unknown>;
  }>;
  fused_events: Array<{
    id: string;
    title: string;
    ts: string;
    event_type: string;
    contributing_sources: string[];
    time_spread_seconds: number;
    confidence: number;
    explanation: string;
  }>;
}

export interface ResetResponse {
  status: string;
  message: string;
  deleted_findings_count: number;
}

export interface SeedResponse {
  status: string;
  case_id: string;
  message: string;
}

export interface GraphCentralityResponse {
  case_id: string;
  betweenness: Record<string, number>;
  degree: Record<string, number>;
}

export interface Keyframe {
  frame_index: number;
  timestamp: number;
  thumbnail_base64: string;
  difference_score: number;
  is_scene_change: boolean;
}

export interface VideoProcessingResponse {
  evidence_id: string;
  status: "completed" | "failed";
  scene_change_count: number;
  metadata: {
    width: number;
    height: number;
    fps: number;
    frame_count: number;
    duration_seconds: number;
  };
  keyframes: Keyframe[];
}

export interface DecideCandidateResponse {
  ok: boolean;
  candidate_id: string;
  decision: "merged" | "rejected";
}

async function defRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { timeoutMs = 15000, headers: extraHeaders, ...rest } = options;

  // Retrieve current active user session to send JWT
  let accessToken = "";
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      accessToken = data.session.access_token;
    }
  } catch (err) {
    console.warn("[Python API Client] Failed to retrieve Supabase session:", err);
  }

  const headers = new Headers();
  headers.set("Content-Type", "application/json");
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }
  if (extraHeaders) {
    new Headers(extraHeaders).forEach((value, key) => headers.set(key, value));
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const url = `${PYTHON_ENGINE_URL}${path}`;
  try {
    const res = await fetch(url, {
      ...rest,
      headers,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.status === 401) {
      throw new Error("Unauthorized: Access token is missing, expired, or invalid");
    }
    if (res.status === 403) {
      throw new Error("Forbidden: You do not have access to this case/organization resource");
    }
    if (!res.ok) {
      const errorText = await res.text().catch(() => "");
      throw new Error(`API error ${res.status}: ${errorText || res.statusText}`);
    }

    return (await res.json()) as T;
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    if (err instanceof Error) {
      if (err.name === "AbortError") {
        throw new Error(`Request timed out after ${timeoutMs}ms`);
      }
      throw err;
    }
    throw new Error(String(err));
  }
}

/**
 * Unified type-safe client wrapper for the Python Intelligence Engine.
 */
export const pythonClient = {
  /**
   * Check Python engine health
   */
  async getHealth(): Promise<HealthResponse> {
    // Health is registered without prefix, but let's query /health directly.
    return defRequest<HealthResponse>("/health");
  },

  /**
   * Run ChronoTwin gap and contradiction timeline analysis
   */
  async analyzeTimeline(caseId: string, minGapHours = 12.0): Promise<TimelineAnalysisResponse> {
    return defRequest<TimelineAnalysisResponse>(`/api/v1/timeline/analyze/${caseId}`, {
      method: "POST",
      body: JSON.stringify({ min_gap_hours: minGapHours }),
    });
  },

  /**
   * Run Entity Resolution candidate mapping
   */
  async resolveEntities(
    caseId: string,
    threshold = 0.6,
    entityKinds = ["person", "org", "vehicle"],
  ): Promise<EntityResolutionResponse> {
    return defRequest<EntityResolutionResponse>("/api/v1/entity-resolution/resolve", {
      method: "POST",
      body: JSON.stringify({
        case_id: caseId,
        threshold,
        entity_kinds: entityKinds,
      }),
    });
  },

  /**
   * Accept or reject a candidate pair
   */
  async decideEntityCandidate(
    candidateId: string,
    decision: "merged" | "rejected",
  ): Promise<DecideCandidateResponse> {
    return defRequest<DecideCandidateResponse>(
      `/api/v1/entity-resolution/decide/${candidateId}?decision=${decision}`,
      {
        method: "POST",
      },
    );
  },

  /**
   * Run Communication Intelligence spike & NetworkX communities analytics
   */
  async analyzeCommunication(caseId: string): Promise<CommunicationAnalysisResponse> {
    return defRequest<CommunicationAnalysisResponse>(`/api/v1/communication/analyze/${caseId}`, {
      method: "GET",
    });
  },

  /**
   * Trigger SHA-256 hash check and validation
   */
  async verifyEvidenceHash(evidenceId: string): Promise<EvidenceIntegrityResponse> {
    return defRequest<EvidenceIntegrityResponse>(`/api/v1/evidence/integrity/${evidenceId}`, {
      method: "GET",
    });
  },

  /**
   * Retrieve structured Next-Step Recommendations
   */
  async getRecommendations(caseId: string): Promise<RecommendationsResponse> {
    return defRequest<RecommendationsResponse>(`/api/v1/recommendations/${caseId}`, {
      method: "GET",
    });
  },

  /**
   * Retrieve Graph Centrality scores
   */
  async getCentrality(caseId: string): Promise<GraphCentralityResponse> {
    return defRequest<GraphCentralityResponse>(`/api/v1/graph/centrality/${caseId}`, {
      method: "GET",
    });
  },

  /**
   * Process video frame metadata & scene changes
   */
  async processVideo(
    evidenceId: string,
    sampleInterval = 1.0,
    threshold = 0.3,
  ): Promise<VideoProcessingResponse> {
    return defRequest<VideoProcessingResponse>("/api/v1/silenteye/process-video", {
      method: "POST",
      body: JSON.stringify({
        evidence_id: evidenceId,
        sample_interval: sampleInterval,
        threshold: threshold,
      }),
    });
  },

  /**
   * Run unified Case Zero investigation orchestrator
   */
  async runInvestigation(caseId: string): Promise<InvestigationRunResponse> {
    return defRequest<InvestigationRunResponse>(`/api/v1/investigation/run/${caseId}`, {
      method: "POST",
    });
  },

  /**
   * Reset Case Zero generated findings
   */
  async resetInvestigation(caseId: string): Promise<ResetResponse> {
    return defRequest<ResetResponse>(`/api/v1/investigation/reset/${caseId}`, {
      method: "POST",
    });
  },

  /**
   * Seed Case Zero Operation Vanishing Ledger under active profile
   */
  async seedCaseZero(): Promise<SeedResponse> {
    return defRequest<SeedResponse>("/api/v1/investigation/seed", {
      method: "POST",
    });
  },

  /**
   * Generate forensic report and return path
   */
  async generateReport(
    caseId: string,
  ): Promise<{ status: string; report_id: string; file_path: string; url: string }> {
    return defRequest<{ status: string; report_id: string; file_path: string; url: string }>(
      `/api/v1/investigation/report/${caseId}`,
      {
        method: "POST",
      },
    );
  },
};
