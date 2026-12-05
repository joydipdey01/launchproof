"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/provider";
import { inr } from "@/lib/format";

export interface ListingView { id: string; name: string; price: number; demo_price: number | null; qty: number; ai_status: string; ai_reason: string | null; status: string; image: string | null }

export default function ListingRow({ p }: { p: ListingView }) {
  const { t } = useI18n();
  const router = useRouter();
  const [qty, setQty] = useState(String(p.qty));
  const [busy, setBusy] = useState(false);
  const sb = createClient();
  const badge = p.status === "removed" ? ["badge-bad", "Removed by admin"] : p.ai_status === "approved" ? ["badge-ok", p.status === "paused" ? "Paused" : t("ai_approved")] : p.ai_status === "rejected" ? ["badge-bad", t("ai_rejected")] : ["badge-warn", t("ai_pending")];

  async function saveQty() { setBusy(true); await sb.from("products").update({ qty: Math.max(0, Number(qty) || 0) }).eq("id", p.id); setBusy(false); router.refresh(); }
  async function toggle() { setBusy(true); await sb.from("products").update({ status: p.status === "paused" ? "active" : "paused" }).eq("id", p.id); setBusy(false); router.refresh(); }
  async function del() {
    if (!confirm(t("l_delete_confirm"))) return;
    setBusy(true);
    const r = await fetch(`/api/products/${p.id}`, { method: "DELETE" });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { alert(j.error ?? t("c_error")); return; }
    router.refresh();
  }
  async function retry() { setBusy(true); await fetch(`/api/products/${p.id}/review`, { method: "POST" }); setBusy(false); router.refresh(); }

  return (
    <div className="card p-4">
      <div className="flex gap-4">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-sand-100">{/* eslint-disable-next-line @next/next/no-img-element */}{p.image && <img src={p.image} alt="" className="h-full w-full object-cover" />}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2"><Link href={`/product/${p.id}`} className="font-semibold text-brand-900 hover:underline">{p.name}</Link><span className={badge[0]}>{badge[1]}</span></div>
          <p className="text-sm text-ink-soft">{inr(p.demo_price ?? p.price)}{p.demo_price ? ` (${inr(p.price)})` : ""}</p>
          {p.ai_reason && p.ai_status !== "approved" && <p className="mt-1 text-xs text-ink-mute">{p.ai_reason}</p>}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {p.status !== "removed" && (<>
          <label className="text-xs font-medium text-ink-mute" htmlFor={`q${p.id}`}>{t("stock")}</label>
          <input id={`q${p.id}`} type="number" min={0} className="input !w-24 !py-1.5" value={qty} onChange={(e) => setQty(e.target.value)} />
          <button disabled={busy || Number(qty) === p.qty} onClick={saveQty} className="btn-outline btn-sm">{t("c_save")}</button>
          {p.ai_status === "approved" && <button disabled={busy} onClick={toggle} className="btn-ghost btn-sm">{p.status === "paused" ? t("resume") : t("pause")}</button>}
          {p.ai_status === "pending" && <button disabled={busy} onClick={retry} className="btn-ghost btn-sm">{t("ai_retry")}</button>}
        </>)}
        <button disabled={busy} onClick={del} className="btn-ghost btn-sm ml-auto !text-bad hover:!bg-bad-soft">{t("l_delete")}</button>
      </div>
    </div>
  );
}
