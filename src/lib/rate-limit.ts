import "server-only";
import { NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";

type Result = "ok" | "limited" | "error";

/** DB-backed rate limit (works on serverless). */
export async function hit(key: string, max: number, windowSeconds: number): Promise<Result> {
  try {
    const { data, error } = await adminDb().rpc("rate_limit_hit", { p_key: key, p_max: max, p_window_seconds: windowSeconds });
    if (error) {
      // Almost always: wrong SUPABASE_SERVICE_ROLE_KEY, or schema.sql was not run. See server console.
      console.error("[rate-limit] database call failed:", error.message);
      return "error";
    }
    return data === true ? "ok" : "limited";
  } catch (e) {
    console.error("[rate-limit] could not reach Supabase:", e instanceof Error ? e.message : e);
    return "error";
  }
}

/**
 * Returns a ready-made error response when the caller must be stopped, or null when allowed.
 * Fails CLOSED (blocks) if the limiter itself is broken, but says so honestly instead of "too many requests".
 */
export async function limited(key: string | string[], max: number, windowSeconds: number, tooMany = "Too many requests. Please try again later.") {
  for (const k of Array.isArray(key) ? key : [key]) {
    const r = await hit(k, max, windowSeconds);
    if (r === "limited") return NextResponse.json({ error: tooMany }, { status: 429 });
    if (r === "error") {
      const hint = process.env.NODE_ENV !== "production" ? " (Server setup problem: check SUPABASE_SERVICE_ROLE_KEY in .env.local and that supabase/schema.sql was run. Details are in the terminal.)" : "";
      return NextResponse.json({ error: `Service temporarily unavailable.${hint}` }, { status: 503 });
    }
  }
  return null;
}

/** Client IP. On Vercel these headers are set by the platform (a visitor cannot forge them). */
export function clientIp(req: Request) {
  const v = req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-real-ip");
  if (v) return v.split(",")[0].trim();
  const f = req.headers.get("x-forwarded-for");
  return (f ? f.split(",")[0].trim() : "") || "unknown";
}
