import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { inr, readinessScore } from "@/lib/format";
import { Compass, PlusCircle, Package, Store } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Overview() {
  const s = await getSession();
  if (!s) return null; // the dashboard layout already handles a missing session (no redirect loop)
  const { t } = getT();
  const sb = s.supabase;
  const isF = s.profile.role === "founder";

  const { data: orders } = await sb.from("orders").select("id,status,amount,product_id").eq(isF ? "founder_id" : "buyer_id", s.user.id);
  const paid = (orders ?? []).filter((o) => o.status !== "cancelled");
  const stats: [string, string | number][] = [[t("d_stat_orders"), paid.length]];
  let scores: { id: string; name: string; score: number }[] = [];

  if (isF) {
    const { data: prods } = await sb.from("products").select("id,name").eq("founder_id", s.user.id).neq("status", "deleted");
    const ids = (prods ?? []).map((p) => p.id);
    const [{ data: rs }, { data: vs }, { data: cs }] = ids.length ? await Promise.all([
      sb.from("ratings").select("product_id,stars").in("product_id", ids),
      sb.from("votes").select("product_id").in("product_id", ids),
      sb.from("comments").select("product_id").in("product_id", ids),
    ]) : [{ data: [] }, { data: [] }, { data: [] }] as any;
    const allStars = (rs ?? []).map((r: any) => r.stars);
    stats.push([t("d_stat_listings"), ids.length], [t("d_stat_revenue"), inr(paid.reduce((a, o) => a + Number(o.amount), 0))],
      [t("d_stat_rating"), allStars.length ? (allStars.reduce((a: number, b: number) => a + b, 0) / allStars.length).toFixed(1) : "-"]);
    scores = (prods ?? []).map((p) => {
      const r = (rs ?? []).filter((x: any) => x.product_id === p.id);
      return { id: p.id, name: p.name, score: readinessScore({
        prebooks: paid.filter((o) => o.product_id === p.id).length,
        avgRating: r.length ? r.reduce((a: number, b: any) => a + b.stars, 0) / r.length : 0,
        upvotes: (vs ?? []).filter((x: any) => x.product_id === p.id).length,
        comments: (cs ?? []).filter((x: any) => x.product_id === p.id).length }) };
    });
  }
  const label = (n: number) => (n >= 70 ? [t("d_launch"), "badge-ok"] : n >= 40 ? [t("d_improve"), "badge-warn"] : [t("d_rethink"), "badge-bad"]);

  return (
    <div className="space-y-8">
      <div><p className="eyebrow">{isF ? t("a_founder") : t("a_buyer")}</p><h1 className="mt-1 text-3xl">{t("d_welcome")}, {s.profile.full_name.split(" ")[0] || ""}</h1>
        {isF && s.profile.company && <p className="mt-1 text-ink-soft">{s.profile.company}</p>}</div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map(([k, v]) => <div key={k} className="card p-5"><p className="text-xs font-medium text-ink-mute">{k}</p><p className="mt-1 font-display text-3xl text-brand-900">{v}</p></div>)}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {isF ? (<>
          <Link href="/dashboard/listings/new" className="card group flex items-start gap-4 border-brand-200 bg-brand-800 p-5 text-white transition hover:-translate-y-0.5 hover:shadow-lift"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10"><PlusCircle className="h-6 w-6 text-accent-300" /></span><span><span className="block text-lg font-semibold">{t("d_sell_t")}</span><span className="mt-1 block text-sm text-brand-200">{t("d_sell_d")}</span></span></Link>
          <Link href="/dashboard/listings" className="card group flex items-start gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lift"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Store className="h-6 w-6" /></span><span><span className="block text-lg font-semibold text-brand-900">{t("d_go_listings")}</span><span className="mt-1 block text-sm text-ink-soft">{t("d_orders")} · {t("d_score")}</span></span></Link>
        </>) : (<>
          <Link href="/explore" className="card group flex items-start gap-4 border-brand-200 bg-brand-800 p-5 text-white transition hover:-translate-y-0.5 hover:shadow-lift"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10"><Compass className="h-6 w-6 text-accent-300" /></span><span><span className="block text-lg font-semibold">{t("d_buy_t")}</span><span className="mt-1 block text-sm text-brand-200">{t("d_buy_d")}</span></span></Link>
          <Link href="/dashboard/orders" className="card group flex items-start gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lift"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Package className="h-6 w-6" /></span><span><span className="block text-lg font-semibold text-brand-900">{t("d_go_orders")}</span><span className="mt-1 block text-sm text-ink-soft">{t("d_stat_orders")}: {paid.length}</span></span></Link>
        </>)}
      </div>
      {isF ? (
        <div>
          <div className="flex items-center justify-between"><h2 className="text-2xl">{t("d_score")}</h2><Link href="/dashboard/listings/new" className="btn-accent btn-sm">{t("d_new")}</Link></div>
          <div className="mt-4 space-y-3">
            {scores.length === 0 ? <p className="card p-8 text-center text-ink-soft">{t("d_no_listings")}</p> : scores.map((x) => {
              const [text, cls] = label(x.score);
              return (
                <div key={x.id} className="card p-4">
                  <div className="flex items-center justify-between gap-3"><Link href={`/product/${x.id}`} className="font-semibold text-brand-900 hover:underline">{x.name}</Link><span className={cls}>{text} · {x.score}</span></div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-sand-200"><div className="h-full rounded-full bg-brand-700" style={{ width: `${x.score}%` }} /></div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}