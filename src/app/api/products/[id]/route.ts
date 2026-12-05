import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { adminDb } from "@/lib/supabase/admin";
import { limited } from "@/lib/rate-limit";
import { removeProductImages } from "@/lib/storage-cleanup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Founder deletes one of their own listings.
 * - open orders (not yet delivered / cancelled) block deletion, so no buyer is left hanging;
 * - no order history at all: the listing and its photos are removed completely;
 * - has order history: it is hidden from everyone (status "deleted") but kept so past orders and reports stay intact.
 */
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const s = await getSession();
  if (!s || s.profile.banned) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const stop = await limited(`delprod:${s.user.id}`, 20, 3600, "Too many deletions. Try again later.");
  if (stop) return stop;

  const db = adminDb();
  const { data: p } = await db.from("products").select("id,name,images,founder_id,status").eq("id", params.id).eq("founder_id", s.user.id).maybeSingle();
  if (!p || p.status === "deleted") return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { count: open } = await db.from("orders").select("id", { count: "exact", head: true }).eq("product_id", p.id).in("status", ["placed", "packing", "processing", "out_for_delivery"]);
  if ((open ?? 0) > 0) return NextResponse.json({ error: "This listing has open orders. Deliver or decline them first, then delete it." }, { status: 400 });

  const { count: all } = await db.from("orders").select("id", { count: "exact", head: true }).eq("product_id", p.id);
  if ((all ?? 0) === 0) {
    const { error } = await db.from("products").delete().eq("id", p.id);
    if (error) return NextResponse.json({ error: "Could not delete the listing." }, { status: 400 });
    await removeProductImages(p.images ?? []);
    await db.from("audit_log").insert({ action: "founder_delete_listing", target: p.id, note: p.name });
    return NextResponse.json({ ok: true, mode: "removed" });
  }
  const { error } = await db.from("products").update({ status: "deleted" }).eq("id", p.id);
  if (error) return NextResponse.json({ error: "Could not delete the listing." }, { status: 400 });
  await db.from("audit_log").insert({ action: "founder_delete_listing", target: p.id, note: `${p.name} (hidden, order history kept)` });
  return NextResponse.json({ ok: true, mode: "hidden" });
}
