import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdmin, sameOrigin } from "@/lib/admin-session";
import { adminDb } from "@/lib/supabase/admin";
import { removeProductImages } from "@/lib/storage-cleanup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  action: z.enum([
    "approve_product", "reject_product", "remove_product", "restore_product", "delete_product", "purge_product",
    "warn_user", "ban_user", "unban_user", "report_valid", "report_fake", "report_dismiss",
    "set_order_status",
  ]),
  id: z.string().uuid().optional(),
  value: z.string().max(200).optional(),
});

export async function POST(req: Request) {
  if (!sameOrigin(req) || !(await isAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  const { action, id, value } = p.data;
  const db = adminDb();
  const log = (note?: string) => db.from("audit_log").insert({ action, target: id ?? null, note: note ?? value ?? null });
  const need = () => NextResponse.json({ error: "Missing id" }, { status: 400 });
  const ok = async (message = "Done") => { await log(); return NextResponse.json({ ok: true, message }); };
  const notify = (user_id: string | null, kind: string, message: string, link?: string) => db.from("notifications").insert({ user_id, kind, message, link: link ?? null });

  async function ban(userId: string, why: string) {
    await db.from("profiles").update({ banned: true }).eq("id", userId);
    await db.from("products").update({ status: "removed" }).eq("founder_id", userId);
    await notify(userId, "ban", why);
  }

  if (!id) return need();

  switch (action) {
    case "approve_product": await db.from("products").update({ ai_status: "approved", ai_reason: "Approved manually by admin", ai_checked_at: new Date().toISOString() }).eq("id", id); return ok("Listing approved");
    case "reject_product": await db.from("products").update({ ai_status: "rejected", ai_reason: value || "Rejected by admin", ai_checked_at: new Date().toISOString() }).eq("id", id); return ok("Listing rejected");
    case "remove_product": await db.from("products").update({ status: "removed" }).eq("id", id); return ok("Listing removed from public view");
    case "restore_product": await db.from("products").update({ status: "active" }).eq("id", id); return ok("Listing restored");
    case "delete_product": {
      const { count } = await db.from("orders").select("id", { count: "exact", head: true }).eq("product_id", id);
      if ((count ?? 0) > 0) { await db.from("products").update({ status: "removed" }).eq("id", id); await log("soft-deleted (has orders)"); return NextResponse.json({ ok: true, message: "Product has orders, so it was removed (kept for records)." }); }
      await db.from("products").delete().eq("id", id); return ok("Listing deleted");
    }
    case "purge_product": {
      // PERMANENT: deletes the listing, all its orders, reports, ratings, votes, comments and photos. Cannot be undone.
      const { data: pr } = await db.from("products").select("id,name,images,founder_id").eq("id", id).maybeSingle();
      if (!pr) return NextResponse.json({ error: "Listing not found" }, { status: 404 });
      const { data: ords } = await db.from("orders").select("id,buyer_id,status").eq("product_id", id);
      for (const o of ords ?? []) {
        if (["placed", "packing", "processing", "out_for_delivery"].includes(o.status)) await notify(o.buyer_id, "delivery", `Your pre-booking for "${pr.name}" was cancelled because the listing was removed by the admin.`);
      }
      if ((ords ?? []).length) await db.from("orders").delete().eq("product_id", id); // reports on these orders are removed with them
      const { error } = await db.from("products").delete().eq("id", id);
      if (error) return NextResponse.json({ error: "Could not delete: " + error.message }, { status: 400 });
      await removeProductImages(pr.images ?? []);
      await notify(pr.founder_id, "listing", `Your listing "${pr.name}" and its history were permanently deleted by the admin.`);
      await log(`${pr.name} (permanent, ${ords?.length ?? 0} orders removed)`);
      return NextResponse.json({ ok: true, message: "Listing and its full history deleted permanently" });
    }
    case "warn_user": {
      const { data: u } = await db.from("profiles").select("warnings").eq("id", id).single();
      await db.from("profiles").update({ warnings: (u?.warnings ?? 0) + 1 }).eq("id", id);
      await notify(id, "warning", "Warning from LaunchProof admin: please follow the platform rules. Repeated violations lead to termination.");
      return ok("Warning sent");
    }
    case "ban_user": await ban(id, "Your account has been terminated by the admin."); return ok("User terminated");
    case "unban_user": await db.from("profiles").update({ banned: false }).eq("id", id); return ok("User restored");
    case "report_valid": {
      const { data: r } = await db.from("reports").select("founder_id").eq("id", id).single();
      await db.from("reports").update({ status: "valid" }).eq("id", id);
      if (r?.founder_id) await ban(r.founder_id, "Your account was terminated after a valid report about a product.");
      return ok("Report valid - seller terminated");
    }
    case "report_fake": {
      const { data: r } = await db.from("reports").select("buyer_id").eq("id", id).single();
      await db.from("reports").update({ status: "fake" }).eq("id", id);
      if (r?.buyer_id) { await db.from("profiles").update({ banned: true }).eq("id", r.buyer_id); await notify(r.buyer_id, "ban", "Your account was terminated for filing a false report."); }
      return ok("Report fake - buyer terminated");
    }
    case "report_dismiss": await db.from("reports").update({ status: "dismissed" }).eq("id", id); return ok("Report dismissed");
    case "set_order_status": {
      const st = z.enum(["placed", "packing", "processing", "out_for_delivery", "delivered", "received", "cancelled"]).safeParse(value);
      if (!st.success) return NextResponse.json({ error: "Bad status" }, { status: 400 });
      if (st.data === "cancelled") await db.rpc("cancel_order_internal", { p_order: id }); // gives the reserved stock back
      else await db.from("orders").update({ status: st.data, updated_at: new Date().toISOString() }).eq("id", id);
      return ok("Order updated");
    }
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
