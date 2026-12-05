import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listingSchema } from "@/lib/validation";
import { limited } from "@/lib/rate-limit";
import { reviewProduct } from "@/lib/review";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  if (s.profile.role !== "founder") return NextResponse.json({ error: "Only founder accounts can list products." }, { status: 403 });
  if (s.profile.banned) return NextResponse.json({ error: "Your account is suspended." }, { status: 403 });
  const stop = await limited(`list:${s.user.id}`, 10, 3600, "Listing limit reached. Try again later.");
  if (stop) return stop;

  const parsed = listingSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.path.join(".") + ": " + parsed.error.issues[0]?.message }, { status: 400 });
  const v = parsed.data;
  if (v.demo_price && v.demo_price >= v.price) return NextResponse.json({ error: "Demo price must be lower than the expected market price." }, { status: 400 });
  // images must live in this founder's own storage folder
  const prefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/${s.user.id}/`;
  if (v.images.some((u) => !u.startsWith(prefix))) return NextResponse.json({ error: "Invalid image source." }, { status: 400 });

  // inserted with the user's own session so RLS (founder only, AI status 'pending') is enforced
  const { data, error } = await s.supabase.from("products").insert({ ...v, founder_id: s.user.id, demo_price: v.demo_price ?? null }).select("id").single();
  if (error || !data) return NextResponse.json({ error: "Could not save the listing." }, { status: 400 });

  const review = await reviewProduct(data.id);
  return NextResponse.json({ id: data.id, ai_status: review.ai_status, reason: review.reason });
}
