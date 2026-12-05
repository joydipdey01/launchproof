"use client";
import { useState } from "react";
import { LocateFixed, Check, AlertCircle } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import { getPosition, type GeoPoint, type GeoErrorCode } from "@/lib/geo";
import { Spinner } from "@/components/ui";
import type { Messages } from "@/lib/i18n/dict";

const ERR: Record<GeoErrorCode, keyof Messages> = {
  denied: "loc_denied", unavailable: "loc_unavailable", timeout: "loc_timeout", insecure: "loc_insecure", unsupported: "loc_unsupported",
};

/** Live-location button with loading, success and error states. */
export default function LocationButton({ onFound, done, className = "" }: { onFound: (p: GeoPoint) => void | Promise<void>; done?: boolean; className?: string }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<GeoErrorCode | null>(null);

  async function run() {
    setBusy(true); setErr(null);
    try { const p = await getPosition(); await onFound(p); }
    catch (e) { setErr((typeof e === "string" && e in ERR ? e : "unavailable") as GeoErrorCode); }
    setBusy(false);
  }
  const state = busy ? "busy" : done ? "done" : "idle";
  return (
    <div className={className}>
      <button type="button" onClick={run} disabled={busy} aria-live="polite"
        className={`group relative inline-flex h-11 w-full items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-xl px-4 text-sm font-semibold shadow-soft transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 disabled:cursor-wait ${
          state === "done" ? "border border-ok/30 bg-ok-soft text-ok hover:brightness-95" : "bg-gradient-to-r from-brand-800 to-brand-600 text-white hover:-translate-y-0.5 hover:shadow-lift"}`}>
        {state === "busy" ? <Spinner className="h-4 w-4" />
          : state === "done" ? <Check className="h-4 w-4" />
          : <span className="relative grid h-5 w-5 place-items-center"><span className="lp-ping absolute inset-0 rounded-full bg-white/30" aria-hidden="true" /><LocateFixed className="relative h-4 w-4" /></span>}
        <span>{state === "busy" ? t("loc_finding") : state === "done" ? t("loc_done") : t("loc_btn")}</span>
      </button>
      {err && <p className="mt-2 flex items-start gap-1.5 text-xs text-bad" role="alert"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{t(ERR[err])}</p>}
    </div>
  );
}
