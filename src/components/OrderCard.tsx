"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ImagePlus, MapPin, Phone, Star, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import { inr, dateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Messages } from "@/lib/i18n/dict";

export interface OrderView {
  id: string; status: string; qty: number; amount: number; delivery_fee: number; address: string; phone: string; distance_km: number; created_at: string;
  product_id: string; product_name: string; image: string | null; other_name: string; reported: boolean; my_rating: number;
}

const FLOW = ["placed", "packing", "processing", "out_for_delivery", "delivered", "received"];
const tone = (s: string) => ["delivered", "received"].includes(s) ? "badge-ok" : s === "cancelled" ? "badge-bad" : "badge-info";

export default function OrderCard({ o, role, userId }: { o: OrderView; role: "buyer" | "founder"; userId: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("");
  const [stars, setStars] = useState(o.my_rating);
  const [photos, setPhotos] = useState<string[]>([]);
  const [up, setUp] = useState(false);

  async function uploadPhotos(files: FileList | null) {
    if (!files) return;
    setUp(true); setErr("");
    const sb = createClient();
    const next = [...photos];
    for (const file of Array.from(files).slice(0, 3 - photos.length)) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 3 * 1024 * 1024) { setErr("Only JPG, PNG or WebP under 3 MB."); continue; }
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${userId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await sb.storage.from("report-images").upload(path, file, { contentType: file.type });
      if (error) { setErr(error.message); continue; }
      next.push(sb.storage.from("report-images").getPublicUrl(path).data.publicUrl);
    }
    setPhotos(next); setUp(false);
  }

  async function setStatus(status: string) {
    setBusy(true); setErr("");
    const r = await fetch(`/api/orders/${o.id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) setErr(j.error ?? t("c_error")); else router.refresh();
  }
  async function sendReport() {
    setBusy(true);
    const { error } = await createClient().from("reports").insert({ order_id: o.id, buyer_id: userId, reason: reason.trim(), images: photos });
    setBusy(false);
    if (error) setErr(error.message); else { setReporting(false); router.refresh(); }
  }
  async function rate(n: number) {
    setStars(n);
    await createClient().from("ratings").upsert({ product_id: o.product_id, user_id: userId, stars: n });
  }

  const next: Record<string, [string, keyof Messages]> = { placed: ["packing", "act_pack"], packing: ["processing", "act_process"], processing: ["out_for_delivery", "act_out"], out_for_delivery: ["delivered", "act_deliver"] };
  const idx = FLOW.indexOf(o.status);
  // buyer may cancel within 24 hours of booking, until the order is delivered (the database enforces the same rule)
  const canCancel = ["placed", "packing", "processing", "out_for_delivery"].includes(o.status) && Date.now() - new Date(o.created_at).getTime() < 24 * 3600 * 1000;

  return (
    <div className="card p-5">
      <div className="flex gap-4">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-sand-100">{/* eslint-disable-next-line @next/next/no-img-element */}{o.image && <img src={o.image} alt="" className="h-full w-full object-cover" />}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <Link href={`/product/${o.product_id}`} className="font-semibold text-brand-900 hover:underline">{o.product_name} × {o.qty}</Link>
            <span className={tone(o.status)}>{t(`s_${o.status}` as keyof Messages)}</span>
          </div>
          <p className="mt-0.5 text-sm text-ink-soft">{role === "founder" ? "Buyer" : "Seller"}: {o.other_name} · {inr(o.amount)} · {dateTime(o.created_at)}</p>
        </div>
      </div>

      {o.status !== "cancelled" && (
        <ol className="mt-4 flex items-center gap-1" aria-label="Progress">
          {FLOW.map((s, i) => <li key={s} className={`h-1.5 flex-1 rounded-full ${i <= idx ? "bg-ok" : "bg-sand-200"}`} title={s} />)}
        </ol>
      )}

      {role === "founder" && o.status !== "cancelled" && (
        <div className="mt-4 space-y-1 rounded-xl bg-sand-100 p-3 text-sm">
          <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />{o.address} <span className="text-ink-mute">({o.distance_km} km)</span></p>
          <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-brand-500" /><a href={`tel:${o.phone}`} className="font-medium text-brand-700">{o.phone}</a></p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {role === "founder" && next[o.status] && <button disabled={busy} onClick={() => setStatus(next[o.status][0])} className="btn-primary btn-sm">{t(next[o.status][1])}</button>}
        {role === "buyer" && canCancel && <button disabled={busy} onClick={() => confirm(t("o_cancel_confirm")) && setStatus("cancelled")} className="btn-outline btn-sm" title={t("o_cancel_note")}>{t("act_cancel")}</button>}
        {role === "founder" && ["placed", "packing"].includes(o.status) && <button disabled={busy} onClick={() => confirm("Decline this order? The buyer will be notified.") && setStatus("cancelled")} className="btn-outline btn-sm">{t("act_decline")}</button>}
        {role === "buyer" && o.status === "delivered" && <button disabled={busy} onClick={() => setStatus("received")} className="btn-primary btn-sm">{t("act_received")}</button>}
        {role === "buyer" && ["delivered", "received"].includes(o.status) && !o.reported && <button onClick={() => setReporting(!reporting)} className="btn-outline btn-sm">{t("act_report")}</button>}
        {o.reported && <span className="badge-warn">Reported</span>}
        {role === "buyer" && ["delivered", "received"].includes(o.status) && (
          <span className="ml-auto flex items-center gap-1" aria-label={t("act_rated")}>{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => rate(n)} aria-label={`${n}`}><Star className={`h-5 w-5 ${n <= stars ? "fill-accent-400 text-accent-400" : "text-brand-200"}`} /></button>)}</span>
        )}
      </div>
      {reporting && (
        <div className="mt-3 space-y-2">
          <textarea className="input" rows={3} maxLength={1500} placeholder={t("act_report_ph")} value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex flex-wrap items-center gap-2">
            {photos.map((u) => (
              <div key={u} className="relative h-16 w-16 overflow-hidden rounded-lg border border-sand-200">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={u} alt="" className="h-full w-full object-cover" />
                <button type="button" aria-label="Remove photo" onClick={() => setPhotos(photos.filter((x) => x !== u))} className="absolute right-0 top-0 rounded-bl bg-black/60 p-0.5 text-white"><X className="h-3 w-3" /></button>
              </div>
            ))}
            {photos.length < 3 && (
              <label className="btn-outline btn-sm cursor-pointer gap-1">
                <ImagePlus className="h-4 w-4" />{up ? "Uploading…" : "Add photo of product / food"}
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple capture="environment" className="sr-only" onChange={(e) => { uploadPhotos(e.target.files); e.target.value = ""; }} disabled={up} />
              </label>
            )}
            <span className="text-xs text-ink-mute">Optional, up to 3 photos. The admin will see them.</span>
          </div>
          <button disabled={busy || up || reason.trim().length < 5} onClick={sendReport} className="btn-danger btn-sm">{t("act_send_report")}</button>
        </div>
      )}
      {role === "buyer" && canCancel && <p className="mt-2 text-xs text-ink-mute">{t("o_cancel_note")}</p>}
      {err && <p className="mt-3 text-sm text-bad" role="alert">{err}</p>}
    </div>
  );
}
