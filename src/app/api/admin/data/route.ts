import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-session";
import { adminDb } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const db = adminDb();
  const [notifs, products, orders, reports, users, audit, ratings] = await Promise.all([
    db.from("notifications").select("id,kind,message,created_at").is("user_id", null).order("created_at", { ascending: false }).limit(150),
    db.from("products").select("id,name,category,price,demo_price,qty,ai_status,ai_reason,status,founder_id,created_at,location_text,images,founder:profiles!founder_id(full_name,company,banned,warnings)").order("created_at", { ascending: false }).limit(300),
    db.from("orders").select("id,qty,amount,status,address,phone,distance_km,created_at,product:products!product_id(name),buyer:profiles!buyer_id(full_name),founder:profiles!founder_id(full_name,company)").order("created_at", { ascending: false }).limit(300),
    db.from("reports").select("id,reason,images,status,created_at,order_id,buyer_id,founder_id,product:products!product_id(name),buyer:profiles!buyer_id(full_name,banned),founder:profiles!founder_id(full_name,company,banned)").order("created_at", { ascending: false }).limit(200),
    db.from("profiles").select("id,full_name,company,role,banned,warnings,created_at").order("created_at", { ascending: false }).limit(500),
    db.from("audit_log").select("action,target,note,created_at").order("created_at", { ascending: false }).limit(60),
    db.from("ratings").select("product_id,user_id,stars,created_at,product:products!product_id(name,founder:profiles!founder_id(full_name,company)),rater:profiles!user_id(full_name)").order("created_at", { ascending: false }).limit(500),
  ]);
  const warnings = Object.entries({ notifications: notifs, products, orders, reports, users, audit, ratings })
    .filter(([, r]) => r.error).map(([k, r]) => `${k}: ${r.error!.message}`);
  if (warnings.length) console.error("[admin/data]", warnings);
  const ordersTotal = (orders.data ?? []).filter((o) => o.status !== "cancelled").reduce((a, o) => a + Number(o.amount), 0);
  return NextResponse.json({
    stats: {
      users: users.data?.length ?? 0,
      founders: users.data?.filter((u) => u.role === "founder").length ?? 0,
      listings: products.data?.length ?? 0,
      pendingListings: products.data?.filter((p) => p.ai_status === "pending").length ?? 0,
      orders: orders.data?.length ?? 0,
      openReports: reports.data?.filter((r) => r.status === "open").length ?? 0,
      bookedTotal: ordersTotal,
    },
    notifications: notifs.data ?? [], products: products.data ?? [], orders: orders.data ?? [],
    reports: reports.data ?? [], users: users.data ?? [], audit: audit.data ?? [], ratings: ratings.data ?? [], warnings,
  }, { headers: { "Cache-Control": "no-store" } });
}
