import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const GATEWAY_CHAT = "https://ai.gateway.lovable.dev/v1/chat/completions";
const GATEWAY_STT = "https://ai.gateway.lovable.dev/v1/audio/transcriptions";
const MODEL = "google/gemini-3-flash-preview";
const STT_MODEL = "openai/gpt-4o-mini-transcribe";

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
  const res = await fetch(GATEWAY_CHAT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
  });
  if (res.status === 429) throw new Error("AI rate limit — try again shortly");
  if (res.status === 402) throw new Error("AI credits exhausted — add credits to your workspace");
  if (!res.ok) throw new Error(`AI gateway error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = await res.json();
  return j.choices?.[0]?.message?.content ?? "";
}

async function callAiVision(system: string, prompt: string, imageDataUrl: string, expectJson = false): Promise<string> {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("LOVABLE_API_KEY not configured");
  const body: any = {
    model: MODEL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: [
        { type: "text", text: prompt },
        { type: "image_url", image_url: { url: imageDataUrl } },
      ] },
    ],
  };
  if (expectJson) body.response_format = { type: "json_object" };
  const res = await fetch(GATEWAY_CHAT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`AI vision error ${res.status}: ${(await res.text()).slice(0, 300)}`);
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
    const { data: ev } = await supabase.from("evidence").select("name,kind,ai_summary,ocr_text,transcript").eq("case_id", data.caseId).limit(30);
    const { data: tl } = await supabase.from("timeline_events").select("ts,title,kind,actor").eq("case_id", data.caseId).order("ts").limit(30);
    const context_text = [
      `CASE ${c.code} — ${c.title}`,
      `Status: ${c.status}, Priority: ${c.priority}, Location: ${c.location ?? "unknown"}`,
      `Description: ${c.description ?? "(none)"}`,
      `\nEvidence (${ev?.length ?? 0}):`,
      ...(ev ?? []).map((e: any) => `- ${e.name} [${e.kind}]${e.ai_summary ? `: ${e.ai_summary}` : ""}${e.ocr_text ? ` | OCR: ${String(e.ocr_text).slice(0, 200)}` : ""}${e.transcript ? ` | Transcript: ${String(e.transcript).slice(0, 200)}` : ""}`),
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
    const extra = [
      e.ocr_text ? `OCR text: ${String(e.ocr_text).slice(0, 800)}` : "",
      e.transcript ? `Transcript: ${String(e.transcript).slice(0, 800)}` : "",
    ].filter(Boolean).join("\n");
    const summary = await callAi(
      "You describe forensic evidence artifacts concisely (2-3 sentences). Neutral, factual, no speculation.",
      `Evidence file "${e.name}" (${e.kind}, ${e.size} bytes). Labels: ${(e.labels ?? []).join(", ") || "none"}.\n${extra}\nGenerate a brief investigator-facing description.`,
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

// ---------- OCR image / PDF ----------
const OcrInput = z.object({ evidenceId: z.string().uuid() });
export const ocrEvidence = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => OcrInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: e } = await supabase.from("evidence").select("*").eq("id", data.evidenceId).maybeSingle();
    if (!e) throw new Error("Evidence not found");
    if (!e.storage_path) throw new Error("Missing file");
    if (!["image", "pdf", "document"].includes(e.kind)) throw new Error(`OCR not supported for ${e.kind}`);

    const { data: file, error } = await supabase.storage.from("evidence").download(e.storage_path);
    if (error || !file) throw new Error("Could not fetch file from storage");
    const arrayBuf = await file.arrayBuffer();
    const b64 = Buffer.from(arrayBuf).toString("base64");
    const mime = file.type || (e.kind === "image" ? "image/jpeg" : "application/pdf");

    let text: string;
    if (e.kind === "image") {
      text = await callAiVision(
        "You are an OCR engine. Extract every legible text token from the image, preserving line breaks. Return ONLY the extracted text; no commentary.",
        "Extract all text from this image.",
        `data:${mime};base64,${b64}`,
      );
    } else {
      // PDF / document via file part
      const key = process.env.LOVABLE_API_KEY!;
      const res = await fetch(GATEWAY_CHAT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            { role: "system", content: "You extract text from documents. Return only the extracted text." },
            { role: "user", content: [
              { type: "text", text: "Extract all readable text from this document, preserving paragraph structure." },
              { type: "file", file: { filename: e.name, file_data: `data:${mime};base64,${b64}` } },
            ] },
          ],
        }),
      });
      if (!res.ok) throw new Error(`OCR error ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const j = await res.json();
      text = j.choices?.[0]?.message?.content ?? "";
    }

    await supabase.from("evidence").update({ ocr_text: text }).eq("id", data.evidenceId);
    return { text };
  });

// ---------- Transcribe audio / video ----------
const TranscribeInput = z.object({ evidenceId: z.string().uuid() });
export const transcribeEvidence = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => TranscribeInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: e } = await supabase.from("evidence").select("*").eq("id", data.evidenceId).maybeSingle();
    if (!e) throw new Error("Evidence not found");
    if (!e.storage_path) throw new Error("Missing file");
    if (!["audio", "video"].includes(e.kind)) throw new Error(`Transcription not supported for ${e.kind}`);

    const { data: file, error } = await supabase.storage.from("evidence").download(e.storage_path);
    if (error || !file) throw new Error("Could not fetch file from storage");

    const key = process.env.LOVABLE_API_KEY!;
    const form = new FormData();
    form.append("model", STT_MODEL);
    form.append("file", file, e.name);

    const res = await fetch(GATEWAY_STT, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    });
    if (!res.ok) throw new Error(`Transcription error ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const j = await res.json();
    const text: string = j.text ?? "";
    await supabase.from("evidence").update({ transcript: text }).eq("id", data.evidenceId);
    return { text };
  });

// ---------- Generate PDF report ----------
const ReportInput = z.object({ caseId: z.string().uuid(), template: z.enum(["executive", "forensic", "timeline", "risk", "handoff"]), title: z.string().min(1) });
export const generateReportPdf = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ReportInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: c } = await supabase.from("cases").select("*").eq("id", data.caseId).maybeSingle();
    if (!c) throw new Error("Case not found");
    const [{ data: ev }, { data: tl }, { data: people }, { data: orgs }, { data: vehicles }, { data: tasks }] = await Promise.all([
      supabase.from("evidence").select("name,kind,size,ai_summary,ocr_text,transcript,created_at,hash").eq("case_id", data.caseId).limit(40),
      supabase.from("timeline_events").select("ts,title,kind,actor,description").eq("case_id", data.caseId).order("ts").limit(60),
      supabase.from("people").select("name,role,organization,risk").eq("case_id", data.caseId).limit(40),
      supabase.from("organizations").select("name,type,country").eq("case_id", data.caseId).limit(40),
      supabase.from("vehicles").select("plate,make,model,owner").eq("case_id", data.caseId).limit(40),
      supabase.from("tasks").select("title,status,priority,assignee_id").eq("case_id", data.caseId).limit(40),
    ]);

    // Insert report row (generating state)
    const { data: reportRow, error: repErr } = await supabase.from("reports").insert({
      case_id: data.caseId, template: data.template, title: data.title,
      author_id: userId, status: "generating",
    }).select().single();
    if (repErr || !reportRow) throw new Error(repErr?.message ?? "Could not create report");

    // AI narrative
    const contextText = [
      `CASE ${c.code} — ${c.title}`,
      `Status: ${c.status} · Priority: ${c.priority} · Risk: ${c.risk} · Location: ${c.location ?? "unknown"}`,
      c.description ? `\nDescription: ${c.description}` : "",
      `\nEvidence: ${(ev ?? []).length} · People: ${(people ?? []).length} · Orgs: ${(orgs ?? []).length} · Vehicles: ${(vehicles ?? []).length} · Timeline: ${(tl ?? []).length}`,
    ].join("\n");
    const templateBriefs: Record<string, string> = {
      executive: "Write a 4-paragraph executive brief for stakeholders: situation, key findings, risk posture, recommended actions.",
      forensic: "Write a technical forensic narrative (5-6 paragraphs) covering evidence chain, analytical methods, findings, and integrity notes.",
      timeline: "Write a chronological narrative (4-5 paragraphs) reconstructing events with dates, actors, and interpretation.",
      risk: "Write a risk assessment (4 paragraphs): threat surface, adversary profile, exposure drivers, mitigations.",
      handoff: "Write a handoff summary (3 paragraphs) for external counsel: what has been done, what remains, custody status.",
    };
    let narrative = "";
    try {
      narrative = await callAi(templateBriefs[data.template], contextText);
    } catch (err: any) {
      narrative = `[AI narrative unavailable: ${err?.message ?? "error"}]\n\n${c.description ?? ""}`;
    }

    // Build PDF with pdf-lib
    const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const mono = await pdf.embedFont(StandardFonts.Courier);

    const PAGE_W = 595.28, PAGE_H = 841.89;
    const M = 56;
    let page = pdf.addPage([PAGE_W, PAGE_H]);
    let y = PAGE_H - M;

    const drawText = (text: string, opts: { font?: any; size?: number; color?: any; indent?: number } = {}) => {
      const f = opts.font ?? font;
      const size = opts.size ?? 10.5;
      const color = opts.color ?? rgb(0.12, 0.14, 0.2);
      const indent = opts.indent ?? 0;
      const maxWidth = PAGE_W - M * 2 - indent;
      const paragraphs = String(text ?? "").split(/\n/);
      for (const para of paragraphs) {
        const words = para.split(/\s+/);
        let line = "";
        for (const w of words) {
          const test = line ? line + " " + w : w;
          if (f.widthOfTextAtSize(test, size) > maxWidth) {
            if (y < M + size) { page = pdf.addPage([PAGE_W, PAGE_H]); y = PAGE_H - M; }
            page.drawText(line, { x: M + indent, y, size, font: f, color });
            y -= size * 1.35;
            line = w;
          } else line = test;
        }
        if (line) {
          if (y < M + size) { page = pdf.addPage([PAGE_W, PAGE_H]); y = PAGE_H - M; }
          page.drawText(line, { x: M + indent, y, size, font: f, color });
          y -= size * 1.35;
        }
        y -= 2;
      }
    };
    const heading = (text: string, size = 14) => {
      y -= 6;
      if (y < M + size + 8) { page = pdf.addPage([PAGE_W, PAGE_H]); y = PAGE_H - M; }
      page.drawRectangle({ x: M, y: y - 2, width: 3, height: size, color: rgb(0.13, 0.55, 0.95) });
      page.drawText(text, { x: M + 10, y, size, font: bold, color: rgb(0.09, 0.11, 0.16) });
      y -= size * 1.3 + 4;
    };
    const rule = () => {
      page.drawLine({ start: { x: M, y }, end: { x: PAGE_W - M, y }, thickness: 0.5, color: rgb(0.8, 0.82, 0.88) });
      y -= 10;
    };

    // Cover
    page.drawRectangle({ x: 0, y: PAGE_H - 140, width: PAGE_W, height: 140, color: rgb(0.06, 0.08, 0.14) });
    page.drawText("EVIDENCE OS", { x: M, y: PAGE_H - 60, size: 12, font: bold, color: rgb(0.55, 0.85, 1) });
    page.drawText(data.title, { x: M, y: PAGE_H - 95, size: 22, font: bold, color: rgb(1, 1, 1) });
    page.drawText(`${c.code} · ${data.template.toUpperCase()} REPORT`, { x: M, y: PAGE_H - 120, size: 10, font: mono, color: rgb(0.7, 0.75, 0.85) });
    y = PAGE_H - 180;

    heading("Case metadata");
    drawText(`Case: ${c.code} — ${c.title}`);
    drawText(`Status: ${c.status}    Priority: ${c.priority}    Risk score: ${c.risk}`);
    drawText(`Location: ${c.location ?? "—"}    Generated: ${new Date().toISOString()}`);
    rule();

    heading("Narrative");
    drawText(narrative);
    rule();

    heading("Evidence");
    if ((ev ?? []).length === 0) drawText("No evidence recorded.");
    else for (const e of ev!) {
      drawText(`• ${e.name}  [${e.kind}] ${Math.round(Number(e.size ?? 0) / 1024)} KB`, { font: bold });
      if (e.hash) drawText(`  hash: ${e.hash}`, { font: mono, size: 8.5, color: rgb(0.4, 0.44, 0.55), indent: 6 });
      if (e.ai_summary) drawText(e.ai_summary, { indent: 10, size: 10 });
    }
    rule();

    heading("Timeline");
    if ((tl ?? []).length === 0) drawText("No timeline events.");
    else for (const t of tl!) {
      drawText(`${new Date(t.ts).toISOString().slice(0, 16).replace("T", " ")}  ·  ${t.kind}  ·  ${t.title}${t.actor ? " — " + t.actor : ""}`, { font: bold, size: 10 });
      if (t.description) drawText(t.description, { indent: 10, size: 9.5, color: rgb(0.35, 0.4, 0.5) });
    }
    rule();

    heading("Entities");
    drawText(`People (${(people ?? []).length}):`, { font: bold });
    for (const p of people ?? []) drawText(`• ${p.name}${p.role ? " — " + p.role : ""}${p.organization ? " · " + p.organization : ""}${p.risk ? " · risk " + p.risk : ""}`, { indent: 6 });
    drawText(`Organizations (${(orgs ?? []).length}):`, { font: bold });
    for (const o of orgs ?? []) drawText(`• ${o.name}${o.type ? " — " + o.type : ""}${o.country ? " · " + o.country : ""}`, { indent: 6 });
    drawText(`Vehicles (${(vehicles ?? []).length}):`, { font: bold });
    for (const v of vehicles ?? []) drawText(`• ${v.plate}${v.make ? " — " + v.make : ""} ${v.model ?? ""}${v.owner ? " · " + v.owner : ""}`, { indent: 6 });
    rule();

    heading("Tasks");
    if ((tasks ?? []).length === 0) drawText("No tasks recorded.");
    else for (const t of tasks!) drawText(`• [${t.status}] ${t.title}  (${t.priority})`, { indent: 4 });

    // Footer on every page
    const pages = pdf.getPages();
    pages.forEach((p, i) => {
      p.drawText(`EVIDENCE OS · ${c.code} · Page ${i + 1} of ${pages.length}`, {
        x: M, y: 28, size: 8, font: mono, color: rgb(0.5, 0.55, 0.65),
      });
    });

    const bytes = await pdf.save();
    const path = `${data.caseId}/${reportRow.id}.pdf`;
    // Upload to reports bucket (service_role bypasses RLS; we use authenticated client — path prefix ensures policy)
    const { error: upErr } = await supabase.storage.from("reports").upload(path, bytes, {
      contentType: "application/pdf", upsert: true,
    });
    if (upErr) {
      await supabase.from("reports").update({ status: "failed" }).eq("id", reportRow.id);
      throw new Error(`Storage error: ${upErr.message}`);
    }

    await supabase.from("reports").update({
      status: "ready", pages: pages.length, storage_path: path, summary: narrative.slice(0, 400),
    }).eq("id", reportRow.id);

    return { reportId: reportRow.id, path, pages: pages.length };
  });
