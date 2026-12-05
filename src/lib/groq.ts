import "server-only";

export interface ChatMsg { role: "system" | "user" | "assistant"; content: string }

/**
 * The one and only model used by LaunchProof: openai/gpt-oss-120b on Groq.
 * It is hard-coded on purpose. Every AI feature (listing safety review, founder advisor, site guide)
 * goes through groqChat() below, so no other / default model is ever called and there is no fallback.
 */
export const GROQ_MODEL = "openai/gpt-oss-120b";

/** Calls Groq's OpenAI-compatible endpoint. The key lives only in server env. */
export async function groqChat(messages: ChatMsg[], opts: { json?: boolean; maxTokens?: number; temperature?: number; effort?: "low" | "medium" | "high" } = {}) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY is not configured");
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      temperature: opts.temperature ?? 0.5,
      // gpt-oss is a reasoning model: reasoning and the answer share this budget, so keep it generous
      max_completion_tokens: opts.maxTokens ?? 2000,
      reasoning_effort: opts.effort ?? "low",
      include_reasoning: false, // gpt-oss: return only the final answer (Groq does NOT support reasoning_format for gpt-oss)
      ...(opts.json ? { response_format: { type: "json_object" } } : {}),
    }),
    signal: AbortSignal.timeout(30000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Groq error ${res.status}`);
  const j = await res.json();
  const text = String(j.choices?.[0]?.message?.content ?? "").replace(/<\|[a-z_]+\|>/g, "").trim();
  if (!text) throw new Error("Groq returned an empty answer");
  return text;
}

/** Pulls the first JSON object out of a model answer. */
export function parseJson<T = any>(text: string): T {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON in answer");
  return JSON.parse(text.slice(start, end + 1));
}
