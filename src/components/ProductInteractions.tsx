"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Star, ThumbsUp } from "lucide-react";
import LocationButton from "@/components/LocationButton";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/provider";
import { inr, haversineKm } from "@/lib/format";

export interface Comment { id: string; body: string; created_at: string; name: string }

export function RatingVotes({ productId, userId, mine, upvotes, iVoted, own }: { productId: string; userId: string | null; mine: number; upvotes: number; iVoted: boolean; own: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [stars, setStars] = useState(mine);
  const [voted, setVoted] = useState(iVoted);
  const [ups, setUps] = useState(upvotes);
  const sb = createClient();
  if (!userId) return <p className="text-sm text-ink-soft"><Link className="font-semibold text-brand-700 underline" href={`/auth/login?next=/product/${productId}`}>{t("nav_login")}</Link> · {t("p_login_to")}</p>;
  if (own) return <p className="text-sm text-ink-soft">{t("p_own")}</p>;
  async function rate(n: number) {
    setStars(n);
    await sb.from("ratings").upsert({ product_id: productId, user_id: userId, stars: n });
    router.refresh();
  }
  async function vote() {
    if (voted) { await sb.from("votes").delete().eq("product_id", productId).eq("user_id", userId!); setVoted(false); setUps(ups - 1); }
    else { const { error } = await sb.from("votes").insert({ product_id: productId, user_id: userId, value: 1 }); if (!error) { setVoted(true); setUps(ups + 1); } }
  }
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div><p className="mb-1 text-sm font-medium text-brand-800">{t("p_rate")}</p>
        <div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onClick={() => rate(n)} aria-label={`${n} stars`}><Star className={`h-7 w-7 ${n <= stars ? "fill-accent-400 text-accent-400" : "text-brand-200"}`} /></button>
        ))}</div></div>
      <button onClick={vote} className={voted ? "btn-primary btn-sm" : "btn-outline btn-sm"}><ThumbsUp className="h-4 w-4" />{t("p_interested")} · {ups}</button>
    </div>
  );
}

export function Comments({ productId, userId, list, canPost }: { productId: string; userId: string | null; list: Comment[]; canPost: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  async function post(e: React.FormEvent) {
    e.preventDefault(); if (!body.trim() || !userId) return;
    setBusy(true);
    await createClient().from("comments").insert({ product_id: productId, user_id: userId, body: body.trim().slice(0, 1000) });
    setBody(""); setBusy(false); router.refresh();
  }
  return (
    <div>
      <h2 className="text-2xl">{t("p_comments")} ({list.length})</h2>
      {canPost && userId && (
        <form onSubmit={post} className="mt-4 flex gap-2">
          <input className="input" value={body} onChange={(e) => setBody(e.target.value)} placeholder={t("p_comment_ph")} maxLength={1000} />
          <button className="btn-primary" disabled={busy || !body.trim()}>{t("p_post")}</button>
        </form>
      )}
      <ul className="mt-5 space-y-4">
        {list.map((c) => (
          <li key={c.id} className="rounded-xl bg-sand-100 p-4"><p className="text-sm font-semibold text-brand-900">{c.name}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm text-ink-soft">{c.body}</p></li>
        ))}
      </ul>
    </div>
  );
}

interface PrebookProduct { id: string; unit: number; qty: number; free_km: number; max_km: number; delivery_charge: number; lat: number | null; lng: number | null; location_text: string }
export function PrebookBox({ p, userId, defaults }: { p: PrebookProduct; userId: string | null; defaults: { phone: string; address: string } }) {
  const { t } = useI18n();
  const router = useRouter();
  const maxQty = Math.min(p.qty, 100);
  const [qty, setQty] = useState("");            // empty on purpose: the buyer types what they need
  const [address, setAddress] = useState(defaults.address);
  const [phone, setPhone] = useState(defaults.phone);
  const [km, setKm] = useState("");
  const [geo, setGeo] = useState<{ lat: number; lng: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const sellerHasGps = p.lat != null && p.lng != null;
  const qtyNum = /^\d+$/.test(qty) ? Number(qty) : 0;
  const qtyOk = qtyNum >= 1 && qtyNum <= maxQty;
  const liveDist = geo && sellerHasGps ? haversineKm(p.lat!, p.lng!, geo.lat, geo.lng) : null;   // computed from the live location
  const distValue = liveDist != null ? liveDist : km.trim() === "" ? null : Number(km);
  const distOk = distValue != null && Number.isFinite(distValue) && distValue >= 0;
  const fee = distOk && distValue! > p.free_km ? p.delivery_charge : 0;
  const total = p.unit * qtyNum + fee;
  const tooFar = distOk && p.max_km > 0 && distValue! > p.max_km;

  function onLive(pos: { lat: number; lng: number }) {
    setGeo({ lat: pos.lat, lng: pos.lng });
    if (sellerHasGps) setKm(String(haversineKm(p.lat!, p.lng!, pos.lat, pos.lng)));
  }
  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (!qtyOk) { setErr(`${t("p_qty_err")} 1 - ${maxQty}`); return; }
    if (!distOk) { setErr(t("p_dist_req")); return; }
    if (tooFar) { setErr(`${t("p_too_far")} ${p.max_km} km`); return; }
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: p.id, qty: qtyNum, address, phone, distanceKm: distValue ?? 0, lat: geo?.lat, lng: geo?.lng }) });
      const j = await r.json();
      if (r.ok && j.orderId) { router.push("/dashboard/orders"); router.refresh(); return; }
      setErr(j.error ?? t("c_error"));
    } catch { setErr(t("c_error")); }
    setBusy(false);
  }

  if (!userId) return <Link href={`/auth/login?next=/product/${p.id}`} className="btn-accent w-full">{t("p_login_to")}</Link>;
  return (
    <form onSubmit={pay} className="space-y-4">
      <div><label className="label" htmlFor="pb-qty">{t("p_qty")}</label>
        <input id="pb-qty" type="text" inputMode="numeric" autoComplete="off" required value={qty} placeholder={`${t("p_qty_ph")} (1 - ${maxQty})`}
          onChange={(e) => setQty(e.target.value.replace(/\D/g, "").slice(0, 3))} className="input" aria-invalid={qty !== "" && !qtyOk} />
        {qty !== "" && !qtyOk && <p className="mt-1 text-xs text-bad">{t("p_qty_err")} 1 - {maxQty}</p>}</div>
      <div><label className="label">{t("p_addr")}</label><textarea required minLength={8} maxLength={400} rows={2} value={address} onChange={(e) => setAddress(e.target.value)} className="input" /></div>
      <div><label className="label">{t("p_phone")}</label><input required type="tel" inputMode="tel" pattern="[+]?[0-9 \-]{10,15}" value={phone} onChange={(e) => setPhone(e.target.value)} className="input" /></div>
      <div><label className="label" htmlFor="pb-km">{t("p_dist")}</label>
        <LocationButton done={!!geo} onFound={onLive} />
        <input id="pb-km" type="number" min={0} step="0.1" inputMode="decimal" value={km} readOnly={liveDist != null} placeholder={t("p_dist_ph")}
          onChange={(e) => setKm(e.target.value)} className={`input mt-2 ${liveDist != null ? "bg-sand-100" : ""}`} />
        {liveDist != null && <p className="mt-1 flex items-center justify-between text-xs text-ok"><span>{t("p_dist_auto")}: {liveDist} km</span><button type="button" className="font-semibold underline" onClick={() => { setGeo(null); setKm(""); }}>{t("p_dist_manual")}</button></p>}
        {geo && !sellerHasGps && <p className="mt-1 text-xs text-ink-mute">{t("p_no_gps")}</p>}
        {tooFar && <p className="mt-1 text-xs text-bad">{t("p_too_far")} {p.max_km} km</p>}</div>
      <div className="rounded-xl bg-sand-100 p-4 text-sm">
        <div className="flex justify-between"><span>{inr(p.unit)} × {qtyNum || "-"}</span><span>{inr(p.unit * qtyNum)}</span></div>
        <div className="mt-1 flex justify-between text-ink-soft"><span>{t("p_delivery")}</span><span>{!distOk ? "-" : fee ? inr(fee) : "Free"}</span></div>
        <div className="mt-2 flex justify-between border-t border-sand-300 pt-2 text-base font-bold text-brand-900"><span>{t("p_total")}</span><span>{qtyOk ? inr(total) : "-"}</span></div>
      </div>
      {err && <p className="rounded-lg bg-bad-soft p-3 text-sm text-bad" role="alert">{err}</p>}
      <button className="btn-accent btn-lg w-full" disabled={busy || !qtyOk || !distOk || tooFar}>{busy ? t("p_paying") : qtyOk ? `${t("p_pay")} · ${inr(total)}` : t("p_pay")}</button>
      <p className="text-center text-xs text-ink-mute">{t("p_secure")}</p>
    </form>
  );
}
