// EVIDENCE OS — service interfaces
// TODO: Replace mock implementations with real backend calls.
// Every function preserves a stable typed contract so callers do not change.

import type { GraphEdge, GraphNode, TimelineEvent } from "@/lib/types";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface OcrResult {
  text: string;
  entities: { kind: string; value: string }[];
  confidence: number;
}
export const ocrService = {
  async run(_fileId: string): Promise<OcrResult> {
    await delay(400);
    return {
      text: "Wire authorization signed by E. Marek on 14 March 2024, referencing account CH93 …",
      entities: [
        { kind: "person", value: "Elias Marek" },
        { kind: "date", value: "2024-03-14" },
        { kind: "iban", value: "CH93 ****" },
      ],
      confidence: 0.94,
    };
  },
};

export interface Detection {
  label: string;
  confidence: number;
  box?: [number, number, number, number];
}
export const visionService = {
  async detect(_fileId: string): Promise<Detection[]> {
    await delay(500);
    return [
      { label: "person", confidence: 0.97, box: [120, 84, 220, 340] },
      { label: "vehicle", confidence: 0.92, box: [440, 210, 320, 180] },
      { label: "backpack", confidence: 0.71 },
    ];
  },
};

export const speechService = {
  async transcribe(_id: string) {
    await delay(600);
    return { text: "Sample transcription…", segments: [] as any[] };
  },
};
export const videoAnalysisService = {
  async analyze(_id: string) {
    await delay(800);
    return { scenes: 6, shots: 42, tracks: 3 };
  },
};
export const objectDetectionService = visionService;
export const faceDetectionService = {
  async detect(_id: string) {
    await delay(500);
    return [{ id: "face_1", confidence: 0.93 }];
  },
};
export const lprService = {
  async recognize(_id: string) {
    await delay(400);
    return [{ plate: "GE·482·KL", confidence: 0.88 }];
  },
};
export const documentParserService = {
  async parse(_id: string) {
    await delay(300);
    return { pages: 12, tables: 3, images: 2 };
  },
};
export const transcriptionService = speechService;

export const timelineEngine = {
  async reconstruct(_caseId: string): Promise<TimelineEvent[]> {
    await delay(600);
    return [];
  },
};
export const graphEngine = {
  async expand(_nodeId: string): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }> {
    await delay(400);
    return { nodes: [], edges: [] };
  },
};
export const evidenceEngine = {
  async correlate(_caseId: string) {
    await delay(500);
    return { pairs: 12 };
  },
};
export const riskAnalysisService = {
  async score(_caseId: string) {
    await delay(300);
    return { score: 72, drivers: ["cross-border wire", "sanctioned adjacency"] };
  },
};
export const reportGenerator = {
  async generate(_caseId: string, _template: string) {
    await delay(1200);
    return { url: "#", pages: 14 };
  },
};
export const recommendationEngine = {
  async suggest(_caseId: string) {
    await delay(300);
    return ["Interview witness #3", "Cross-check LPR against border-crossing logs"];
  },
};
export const contradictionService = {
  async find(_caseId: string) {
    await delay(400);
    return { contradictions: 2 };
  },
};
export const duplicateService = {
  async find(_caseId: string) {
    await delay(300);
    return { duplicates: 4 };
  },
};
export const summaryService = {
  async summarize(_target: string) {
    await delay(400);
    return { summary: "…" };
  },
};

export const services = {
  ocr: ocrService,
  vision: visionService,
  speech: speechService,
  video: videoAnalysisService,
  timeline: timelineEngine,
  graph: graphEngine,
  evidence: evidenceEngine,
  objects: objectDetectionService,
  faces: faceDetectionService,
  lpr: lprService,
  document: documentParserService,
  transcription: transcriptionService,
  risk: riskAnalysisService,
  report: reportGenerator,
  recommend: recommendationEngine,
  contradictions: contradictionService,
  duplicates: duplicateService,
  summary: summaryService,
};
