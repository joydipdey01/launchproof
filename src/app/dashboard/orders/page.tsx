import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import OrderCard, { type OrderView } from "@/components/OrderCard";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const s = await getSession();
  if (!s) return null; // the dashboard layout already handles a missing session (no redirect loop)
  const { t } = getT();
  const sb = s.supabase;
  const col = s.profile.role === "founder" ? "founder_id" : "buyer_id";
  const { data: orders } = await sb.from("orders").select("*").eq(col, s.user.id).order("created_at", { ascending: false }).limit(100);
  const list = orders ?? [];
  const visible = list;
  const pids = Array.from(new Set(visible.map((o) => o.product_id)));
  const otherIds = Array.from(new Set(visible.map((o) => (s.profile.role === "founder" ? o.buyer_id : o.founder_id))));
  const [{ data: prods }, { data: people }, { data: reps }, { data: rats }] = await Promise.all([
    pids.length ? sb.from("products").select("id,name,images").in("id", pids) : Promise.resolve({ data: [] as any[] }),
    otherIds.length ? sb.from("public_profiles").select("id,full_name,company").in("id", otherIds) : Promise.resolve({ data: [] as any[] }),
    s.profile.role === "buyer" ? sb.from("reports").select("order_id") : Promise.resolve({ data: [] as any[] }),
    s.profile.role === "buyer" ? sb.from("ratings").select("product_id,stars").eq("user_id", s.user.id) : Promise.resolve({ data: [] as any[] }),
  ]);
  const pm = Object.fromEntries((prods ?? []).map((p) => [p.id, p]));
  const um = Object.fromEntries((people ?? []).map((p) => [p.id, p.company || p.full_name]));
  const reported = new Set((reps ?? []).map((r) => r.order_id));
  const rm = Object.fromEntries((rats ?? []).map((r) => [r.product_id, r.stars]));
  const views: OrderView[] = visible.map((o) => ({
    id: o.id, status: o.status, qty: o.qty, amount: Number(o.amount), delivery_fee: Number(o.delivery_fee), address: o.address, phone: o.phone,
    distance_km: Number(o.distance_km), created_at: o.created_at, product_id: o.product_id, product_name: pm[o.product_id]?.name ?? "Product",
    image: pm[o.product_id]?.images?.[0] ?? null, other_name: um[s.profile.role === "founder" ? o.buyer_id : o.founder_id] ?? "-",
    reported: reported.has(o.id), my_rating: rm[o.product_id] ?? 0,
  }));
  return (
    <div>
      <h1 className="text-3xl">{t("d_orders")}</h1>
      <div className="mt-6 space-y-4">
        {views.length === 0 ? <p className="card p-10 text-center text-ink-soft">{t("d_no_orders")}</p> : views.map((o) => <OrderCard key={o.id} o={o} role={s.profile.role} userId={s.user.id} />)}
      </div>
    </div>
  );
}
