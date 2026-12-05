import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { CardProduct } from "@/components/ProductCard";

/** Loads public product cards with rating summaries and founder company names. */
export async function loadCards(opts: { q?: string; cat?: string; sort?: string; limit?: number } = {}): Promise<CardProduct[]> {
  const sb = createClient();
  let query = sb.from("products").select("id,name,category,price,demo_price,qty,images,location_text,founder_id,created_at").eq("ai_status", "approved").eq("status", "active");
  if (opts.cat) query = query.eq("category", opts.cat);
  if (opts.q) query = query.ilike("name", `%${opts.q.replace(/[%,]/g, " ").slice(0, 60)}%`);
  query = opts.sort === "low" ? query.order("price", { ascending: true }) : query.order("created_at", { ascending: false });
  const { data } = await query.limit(opts.limit ?? 60);
  const rows = data ?? [];
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const fids = Array.from(new Set(rows.map((r) => r.founder_id)));
  const [{ data: rs }, { data: fs }] = await Promise.all([
    sb.from("ratings").select("product_id,stars").in("product_id", ids),
    sb.from("public_profiles").select("id,company").in("id", fids),
  ]);
  const agg: Record<string, { s: number; n: number }> = {};
  (rs ?? []).forEach((r) => { const a = (agg[r.product_id] ??= { s: 0, n: 0 }); a.s += r.stars; a.n++; });
  const comp = Object.fromEntries((fs ?? []).map((f) => [f.id, f.company]));
  let cards: CardProduct[] = rows.map((r) => ({
    id: r.id, name: r.name, category: r.category, price: Number(r.price), demo_price: r.demo_price ? Number(r.demo_price) : null,
    qty: r.qty, images: r.images ?? [], location_text: r.location_text, company: comp[r.founder_id],
    avg: agg[r.id] ? agg[r.id].s / agg[r.id].n : 0, count: agg[r.id]?.n ?? 0,
  }));
  if (opts.sort === "rated") cards = cards.sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0) || (b.count ?? 0) - (a.count ?? 0));
  return cards;
}
