"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ImagePlus, X } from "lucide-react";
import LocationButton from "@/components/LocationButton";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/provider";
import { CATEGORIES, MAX_IMAGES } from "@/lib/constants";
import type { Messages } from "@/lib/i18n/dict";

export default function ListingForm({ userId }: { userId: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [f, setF] = useState({ name: "", category: "food", description: "", ingredients: "", price: "", demo_price: "", qty: "50", mode: "both", location_text: "", free_km: "5", max_km: "0", delivery_charge: "0" });
  const [geo, setGeo] = useState<{ lat: number; lng: number } | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [up, setUp] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<{ ai_status: string; reason: string } | null>(null);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function upload(files: FileList | null) {
    if (!files) return;
    setUp(true); setErr("");
    const sb = createClient();
    const next = [...images];
    for (const file of Array.from(files).slice(0, MAX_IMAGES - images.length)) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 3 * 1024 * 1024) { setErr("Only JPG, PNG or WebP under 3 MB."); continue; }
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${userId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await sb.storage.from("product-images").upload(path, file, { contentType: file.type });
      if (error) { setErr(error.message); continue; }
      next.push(sb.storage.from("product-images").getPublicUrl(path).data.publicUrl);
    }
    setImages(next); setUp(false);
  }
  const [autoLoc, setAutoLoc] = useState(false);
  async function onLive(pos: { lat: number; lng: number }) {
    setGeo({ lat: pos.lat, lng: pos.lng });
    try {
      const r = await fetch(`/api/geo/reverse?lat=${pos.lat}&lng=${pos.lng}`);
      const j = await r.json().catch(() => ({}));
      // only fill the box when it is empty or was filled automatically before; never overwrite what the founder typed
      if (j.label && (!f.location_text.trim() || autoLoc)) { setF((v) => ({ ...v, location_text: j.label })); setAutoLoc(true); }
    } catch { /* the area name can be typed by hand; the GPS point is still saved */ }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await fetch("/api/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
      ...f, price: Number(f.price), demo_price: f.demo_price ? Number(f.demo_price) : null, qty: Number(f.qty),
      free_km: Number(f.free_km), max_km: Number(f.max_km), delivery_charge: Number(f.delivery_charge), lat: geo?.lat ?? null, lng: geo?.lng ?? null, images }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(j.error ?? t("c_error")); return; }
    setRes({ ai_status: j.ai_status, reason: j.reason });
  }

  if (res) return (
    <div className="card p-8 text-center">
      <p className={res.ai_status === "approved" ? "badge-ok" : res.ai_status === "rejected" ? "badge-bad" : "badge-warn"}>{res.ai_status}</p>
      <p className="mt-4 text-lg text-brand-900">{res.ai_status === "approved" ? t("l_ok") : res.ai_status === "rejected" ? `${t("l_bad")} ${res.reason}` : t("l_wait")}</p>
      <button className="btn-primary mt-6" onClick={() => router.push("/dashboard/listings")}>{t("d_listings")}</button>
    </div>
  );

  return (
    <form onSubmit={submit} className="card space-y-5 p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label className="label">{t("l_name")}</label><input required minLength={2} maxLength={120} className="input" value={f.name} onChange={set("name")} /></div>
        <div><label className="label">{t("l_cat")}</label><select className="input" value={f.category} onChange={set("category")}>{CATEGORIES.map((c) => <option key={c} value={c}>{t(`cat_${c}` as keyof Messages)}</option>)}</select></div>
      </div>
      <div><label className="label">{t("l_desc")}</label><textarea required minLength={10} maxLength={4000} rows={5} className="input" value={f.description} onChange={set("description")} /></div>
      <div><label className="label">{t("l_ing")}</label><textarea maxLength={2000} rows={2} className="input" value={f.ingredients} onChange={set("ingredients")} /></div>
      <div className="grid gap-5 sm:grid-cols-3">
        <div><label className="label">{t("l_price")}</label><input required type="number" min={1} step="0.01" className="input" value={f.price} onChange={set("price")} /></div>
        <div><label className="label">{t("l_demo")}</label><input type="number" min={1} step="0.01" className="input" value={f.demo_price} onChange={set("demo_price")} /></div>
        <div><label className="label">{t("l_qty")}</label><input required type="number" min={1} className="input" value={f.qty} onChange={set("qty")} /></div>
      </div>
      <div><label className="label">{t("l_mode")}</label>
        <select className="input" value={f.mode} onChange={set("mode")}><option value="both">{t("l_mode_both")}</option><option value="prebook">{t("l_mode_prebook")}</option><option value="review">{t("l_mode_review")}</option></select></div>
      <fieldset className="space-y-5 rounded-xl border border-sand-200 p-5">
        <legend className="px-2 text-sm font-semibold text-brand-800">{t("p_delivery")}</legend>
        <div><label className="label">{t("l_loc")}</label>
          <input required className="input" value={f.location_text} onChange={(e) => { setAutoLoc(false); set("location_text")(e); }} placeholder="e.g. Salt Lake, Kolkata" />
          <LocationButton className="mt-2.5 sm:max-w-xs" done={!!geo} onFound={onLive} />
          {geo && <p className="mt-1.5 text-xs text-ink-mute">{t("loc_saved_note")}</p>}</div>
        <div className="grid items-end gap-5 sm:grid-cols-3">
          <div><label className="label">{t("l_free")}</label><input type="number" min={0} step="0.5" className="input" value={f.free_km} onChange={set("free_km")} /></div>
          <div><label className="label">{t("l_max")}</label><input type="number" min={0} step="0.5" className="input" value={f.max_km} onChange={set("max_km")} /></div>
          <div><label className="label">{t("l_charge")}</label><input type="number" min={0} className="input" value={f.delivery_charge} onChange={set("delivery_charge")} /></div>
        </div>
      </fieldset>
      <div><label className="label">{t("l_photos")}</label>
        <div className="flex flex-wrap gap-3">
          {images.map((u) => (
            <div key={u} className="relative h-24 w-24 overflow-hidden rounded-xl">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={u} alt="" className="h-full w-full object-cover" />
              <button type="button" onClick={() => setImages(images.filter((x) => x !== u))} className="absolute right-1 top-1 rounded-full bg-white/90 p-0.5" aria-label="Remove"><X className="h-3.5 w-3.5" /></button></div>
          ))}
          {images.length < MAX_IMAGES && (
            <label className="grid h-24 w-24 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-brand-200 text-brand-400 hover:border-brand-400">
              <ImagePlus className="h-6 w-6" /><input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => upload(e.target.files)} disabled={up} /></label>
          )}
        </div>
      </div>
      <p className="rounded-lg bg-accent-50 p-3 text-sm text-accent-700">{t("l_note")}</p>
      {err && <p className="rounded-lg bg-bad-soft p-3 text-sm text-bad" role="alert">{err}</p>}
      <button className="btn-accent btn-lg w-full" disabled={busy || up}>{busy ? t("c_loading") : t("l_submit")}</button>
    </form>
  );
}
