import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL = "google/gemini-3-flash-preview";

async function callAi(system: string, user: string, expectJson = false): Promise<string> {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("LOVABLE_API_KEY not configured");
  const body: any = {
    model: MODEL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  };
  if (expectJson) body.response_format = { type: "json_object" };
  const res = await fetch(GATEWAY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
  });
  if (res.status === 429) throw new Error("AI rate limit — try again shortly");
  if (res.status === 402) throw new Error("AI credits exhausted — add credits to your workspace");
  if (!res.ok) throw new Error(`AI gateway error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = await res.json();
  return j.choices?.[0]?.message?.content ?? "";
}

// ---------- Summarize case ----------
const SummarizeCaseInput = z.object({ caseId: z.string().uuid() });
export const summarizeCase = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => SummarizeCaseInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: c } = await supabase.from("cases").select("*").eq("id", data.caseId).maybeSingle();
    if (!c) throw new Error("Case not found");
    const { data: ev } = await supabase.from("evidence").select("name,kind,ai_summary").eq("case_id", data.caseId).limit(30);
    const { data: tl } = await supabase.from("timeline_events").select("ts,title,kind,actor").eq("case_id", data.caseId).order("ts").limit(30);
    const context_text = [
      `CASE ${c.code} — ${c.title}`,
      `Status: ${c.status}, Priority: ${c.priority}, Location: ${c.location ?? "unknown"}`,
      `Description: ${c.description ?? "(none)"}`,
      `\nEvidence (${ev?.length ?? 0}):`,
      ...(ev ?? []).map((e) => `- ${e.name} [${e.kind}]${e.ai_summary ? `: ${e.ai_summary}` : ""}`),
      `\nTimeline (${tl?.length ?? 0}):`,
      ...(tl ?? []).map((t) => `- ${t.ts} • ${t.kind} • ${t.title}${t.actor ? ` (${t.actor})` : ""}`),
    ].join("\n");
    const summary = await callAi(
      "You are a senior investigator writing a concise executive brief for a case. Return 3 short paragraphs: (1) situation, (2) key findings, (3) recommended next steps. Use crisp neutral language.",
      context_text,
    );
    return { summary };
  });

// ---------- Risk score ----------
const RiskInput = z.object({ caseId: z.string().uuid() });
export const scoreCaseRisk = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => RiskInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: c } = await supabase.from("cases").select("*").eq("id", data.caseId).maybeSingle();
    if (!c) throw new Error("Case not found");
    const { data: ev } = await supabase.from("evidence").select("name,kind").eq("case_id", data.caseId).limit(20);
    const { data: people } = await supabase.from("people").select("name,role,risk").eq("case_id", data.caseId).limit(20);
    const prompt = `Assess investigative risk for case:\n${c.code} — ${c.title}\nPriority ${c.priority}, status ${c.status}\nDescription: ${c.description ?? ""}\nEvidence count: ${ev?.length ?? 0}\nPeople of interest: ${(people ?? []).map((p) => `${p.name}${p.role ? " (" + p.role + ")" : ""}`).join(", ") || "none"}\n\nReturn JSON: {"score": 0-100, "level": "low|medium|high|critical", "drivers": [string...], "recommendation": string}`;
    const text = await callAi(
      "You are a risk analyst. Return ONLY valid JSON matching the requested shape.",
      prompt,
      true,
    );
    let parsed: any = null;
    try { parsed = JSON.parse(text); } catch { parsed = { score: c.risk ?? 50, level: "medium", drivers: [], recommendation: text.slice(0, 200) }; }
    const score = Math.max(0, Math.min(100, Math.round(Number(parsed.score) || 0)));
    await supabase.from("cases").update({ risk: score }).eq("id", data.caseId);
    return { score, level: parsed.level, drivers: parsed.drivers ?? [], recommendation: parsed.recommendation ?? "" };
  });

// ---------- Summarize a single evidence file ----------
const SummarizeEvidenceInput = z.object({ evidenceId: z.string().uuid() });
export const summarizeEvidence = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => SummarizeEvidenceInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: e } = await supabase.from("evidence").select("*").eq("id", data.evidenceId).maybeSingle();
    if (!e) throw new Error("Evidence not found");
    const summary = await callAi(
      "You describe forensic evidence artifacts concisely (2-3 sentences). Neutral, factual, no speculation.",
      `Evidence file "${e.name}" (${e.kind}, ${e.size} bytes). Existing labels: ${(e.labels ?? []).join(", ") || "none"}. Generate a brief investigator-facing description of what this file likely is and why it may be relevant to an investigation.`,
    );
    await supabase.from("evidence").update({ ai_summary: summary }).eq("id", data.evidenceId);
    return { summary };
  });

// ---------- Extract entities from text ----------
const ExtractInput = z.object({ caseId: z.string().uuid(), text: z.string().min(3).max(8000) });
export const extractEntities = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ExtractInput.parse(d))
  .handler(async ({ data }) => {
    const text = await callAi(
      "Extract named entities from investigative text. Return ONLY JSON: {\"people\":[{\"name\":string,\"role\":string?}], \"organizations\":[{\"name\":string,\"type\":string?}], \"vehicles\":[{\"plate\":string,\"description\":string?}], \"locations\":[{\"name\":string}]}. Empty arrays if none.",
      data.text,
      true,
    );
    try { return JSON.parse(text); } catch { return { people: [], organizations: [], vehicles: [], locations: [] }; }
  });
