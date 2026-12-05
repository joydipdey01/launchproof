"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/provider";

export default function SettingsForm({ userId, initial, isFounder }: { userId: string; initial: { full_name: string; company: string; phone: string; address: string }; isFounder: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    const { error } = await createClient().from("profiles").update({
      full_name: f.full_name.trim().slice(0, 100), company: f.company.trim().slice(0, 100), phone: f.phone.trim().slice(0, 20), address: f.address.trim().slice(0, 400),
    }).eq("id", userId);
    setBusy(false); setMsg(error ? error.message : t("st_saved")); router.refresh();
  }
  return (
    <form onSubmit={save} className="card max-w-xl space-y-4 p-6">
      <div><label className="label">{t("st_name")}</label><input required className="input" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></div>
      {isFounder && <div><label className="label">{t("st_company")}</label><input required className="input" value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} /></div>}
      <div><label className="label">{t("st_phone")}</label><input type="tel" className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
      <div><label className="label">{t("st_addr")}</label><textarea rows={2} className="input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></div>
      <div className="flex items-center gap-3"><button className="btn-primary" disabled={busy}>{t("c_save")}</button>{msg && <span className="text-sm text-ok">{msg}</span>}</div>
    </form>
  );
}
