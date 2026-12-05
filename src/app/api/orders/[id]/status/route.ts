import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ status: z.enum(["packing", "processing", "out_for_delivery", "delivered", "received", "cancelled"]) });

/** Founder moves delivery forward; buyer confirms receipt or cancels. Rules are enforced inside set_order_status(). */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  const { error } = await s.supabase.rpc("set_order_status", { p_id: params.id, p_status: p.data.status });
  if (error) return NextResponse.json({ error: error.message.replace(/^.*?:\s*/, "") }, { status: 400 });
  return NextResponse.json({ ok: true });
}
