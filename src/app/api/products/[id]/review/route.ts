import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { reviewProduct } from "@/lib/review";
import { limited } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Founder re-runs the AI safety check on one of their own listings that is still pending (AI was unavailable). Rejected listings cannot be re-rolled. */
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const s = await getSession();
  if (!s || s.profile.banned) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: p } = await s.supabase.from("products").select("id,ai_status").eq("id", params.id).eq("founder_id", s.user.id).single();
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (p.ai_status !== "pending") return NextResponse.json({ error: "Only listings waiting for the AI check can be re-checked." }, { status: 400 });
  const stop = await limited(`rereview:${s.user.id}`, 10, 3600, "Too many reviews. Try later.");
  if (stop) return stop;
  const r = await reviewProduct(p.id);
  return NextResponse.json(r);
}
