import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MapPin, Truck, ImageOff, Star } from "lucide-react";
import { getT } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { inr } from "@/lib/format";
import { RatingVotes, Comments, PrebookBox } from "@/components/ProductInteractions";
import type { Messages } from "@/lib/i18n/dict";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) return {};
  const { data } = await createClient().from("products").select("name,description").eq("id", params.id).maybeSingle();
  return data ? { title: data.name, description: data.description.slice(0, 150) } : {};
}

export default async function ProductPage({ params }: { params: { id: string } }) {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound();
  const { t } = getT();
  const sb = createClient();
  const { data: p } = await sb.from("products").select("*").eq("id", params.id).maybeSingle();
  if (!p || p.status === "deleted") notFound();

  const { data: { user } } = await sb.auth.getUser();
  const [{ data: founder }, { data: ratings }, { data: votes }, { data: comments }, { data: me }] = await Promise.all([
    sb.from("public_profiles").select("full_name,company").eq("id", p.founder_id).single(),
    sb.from("ratings").select("user_id,stars").eq("product_id", p.id),
    sb.from("votes").select("user_id").eq("product_id", p.id),
    sb.from("comments").select("id,body,created_at,user_id").eq("product_id", p.id).order("created_at", { ascending: false }).limit(50),
    user ? sb.from("profiles").select("phone,address").eq("id", user.id).single() : Promise.resolve({ data: null }),
  ]);
  const names: Record<string, string> = {};
  const uids = Array.from(new Set((comments ?? []).map((c) => c.user_id)));
  if (uids.length) (await sb.from("public_profiles").select("id,full_name").in("id", uids)).data?.forEach((u) => (names[u.id] = u.full_name));

  const n = ratings?.length ?? 0;
  const avg = n ? ratings!.reduce((a, r) => a + r.stars, 0) / n : 0;
  const mine = ratings?.find((r) => r.user_id === user?.id)?.stars ?? 0;
  const own = user?.id === p.founder_id;
  const unit = Number(p.demo_price ?? p.price);
  const canBook = p.mode !== "review" && p.status === "active" && p.ai_status === "approved";

  return (
    <div className="wrap grid gap-10 py-10 lg:grid-cols-[1.2fr_.8fr]">
      <div className="space-y-8">
        <div>
          <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-sand-100">
            {p.images?.[0] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-brand-300"><ImageOff className="h-12 w-12" /></div>}
          </div>
          {p.images?.length > 1 && <div className="mt-3 grid grid-cols-4 gap-3">{p.images.slice(1).map((u: string) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={u} src={u} alt="" loading="lazy" className="aspect-square rounded-xl object-cover" />)}</div>}
        </div>
        <div>
          <span className="badge-info">{t(`cat_${p.category}` as keyof Messages)}</span>
          <h1 className="mt-3 text-3xl sm:text-4xl">{p.name}</h1>
          <p className="mt-2 text-sm text-ink-soft">{t("p_by")} <span className="font-semibold text-brand-800">{founder?.company || founder?.full_name}</span>
            {n > 0 && <span className="ml-3 inline-flex items-center gap-1"><Star className="h-4 w-4 fill-accent-400 text-accent-400" />{avg.toFixed(1)} · {n} {t("p_ratings")}</span>}</p>
          {p.ai_status !== "approved" && own && <p className="mt-3 badge-warn">{p.ai_status}: {p.ai_reason}</p>}
          <p className="mt-5 whitespace-pre-wrap leading-relaxed text-ink-soft">{p.description}</p>
          {p.ingredients && <div className="mt-6"><h2 className="text-lg">{t("p_ing")}</h2><p className="mt-1 whitespace-pre-wrap text-sm text-ink-soft">{p.ingredients}</p></div>}
        </div>
        <div className="card space-y-3 p-5 text-sm">
          <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-brand-500" /><span className="font-medium">{t("p_loc")}:</span> {p.location_text}</p>
          <p className="flex items-center gap-2"><Truck className="h-4 w-4 text-brand-500" />
            {t("p_free")} {Number(p.free_km)} km · {t("p_beyond")}: {inr(p.delivery_charge)}{Number(p.max_km) > 0 && <> · {t("p_max")} {Number(p.max_km)} km</>}</p>
        </div>
        <RatingVotes productId={p.id} userId={user?.id ?? null} mine={mine} upvotes={votes?.length ?? 0} iVoted={!!votes?.find((v) => v.user_id === user?.id)} own={own} />
        <Comments productId={p.id} userId={user?.id ?? null} canPost={true}
          list={(comments ?? []).map((c) => ({ id: c.id, body: c.body, created_at: c.created_at, name: names[c.user_id] || "Member" }))} />
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card p-6">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-mute">{p.demo_price ? t("p_demo") : t("p_market")}</p>
          <div className="mt-1 flex items-baseline gap-3"><span className="font-display text-4xl font-semibold text-brand-900">{inr(unit)}</span>{p.demo_price && <span className="text-ink-mute line-through">{inr(p.price)}</span>}</div>
          <p className="mt-1 text-sm text-ink-soft">{p.qty > 0 ? `${p.qty} ${t("p_left")}` : t("p_soldout")}</p>
          <div className="my-5 h-px bg-sand-200" />
          {own ? <p className="text-sm text-ink-soft">{t("p_own")}</p>
            : !canBook ? <p className="text-sm text-ink-soft">{t("p_review_only")}</p>
            : p.qty < 1 ? <p className="font-semibold text-bad">{t("p_soldout")}</p>
            : <PrebookBox userId={user?.id ?? null} defaults={{ phone: me?.phone ?? "", address: me?.address ?? "" }}
                p={{ id: p.id, unit, qty: p.qty, free_km: Number(p.free_km), max_km: Number(p.max_km), delivery_charge: Number(p.delivery_charge), lat: p.lat, lng: p.lng, location_text: p.location_text }} />}
        </div>
      </aside>
    </div>
  );
}
