import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { adminDb } from "@/lib/supabase/admin";
import { orderSchema } from "@/lib/validation";
import { limited } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Creates a pre-booking. The database computes prices, checks stock/limits and notifies the seller and admin. No payment is taken. */
export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  if (s.profile.banned) return NextResponse.json({ error: "Your account is suspended." }, { status: 403 });
  const stop = await limited(`order:${s.user.id}`, 10, 600, "Too many bookings. Please wait a few minutes.");
  if (stop) return stop;

  const parsed = orderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  const b = parsed.data;

  const { data, error } = await adminDb().rpc("create_order_server", {
    p_buyer: s.user.id, p_product: b.productId, p_qty: b.qty, p_address: b.address, p_phone: b.phone,
    p_km: b.distanceKm ?? 0, p_lat: b.lat ?? null, p_lng: b.lng ?? null,
  });
  if (error) return NextResponse.json({ error: error.message.replace(/^.*?:\s*/, "") }, { status: 400 });
  return NextResponse.json({ orderId: (data as any).id });
}
