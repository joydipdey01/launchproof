"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { ShieldCheck, AlertCircle } from "lucide-react";
import { LoadingButton, PasswordInput } from "@/components/ui";

const AdminPanel = dynamic(() => import("./admin/AdminPanel"), { ssr: false });

/** Hidden admin entry: press and hold an empty spot for 3 seconds. */
export default function AdminTrigger() {
  const [stage, setStage] = useState<"closed" | "key" | "panel">("closed");
  const [adminId, setAdminId] = useState("");
  const [password, setPassword] = useState("");
  const [key, setKey] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let sx = 0, sy = 0;
    const interactive = "a,button,input,textarea,select,label,summary,option,[role=button],[role=dialog],[contenteditable],img,video,canvas,svg,iframe,[data-no-admin]";
    const clear = () => { if (timer) { clearTimeout(timer); timer = null; } };
    const down = (e: PointerEvent) => {
      const el = e.target as Element | null;
      if (!el || el.closest(interactive)) return;
      sx = e.clientX; sy = e.clientY; clear();
      timer = setTimeout(async () => {
        timer = null;
        window.getSelection()?.removeAllRanges();
        const r = await fetch("/api/admin/session").then((x) => x.json()).catch(() => ({ ok: false }));
        setStage(r.ok ? "panel" : "key");
      }, 3000);
    };
    const move = (e: PointerEvent) => { if (timer && Math.hypot(e.clientX - sx, e.clientY - sy) > 12) clear(); };
    const opts = { passive: true } as AddEventListenerOptions;
    document.addEventListener("pointerdown", down, opts);
    document.addEventListener("pointermove", move, opts);
    document.addEventListener("pointerup", clear, opts);
    document.addEventListener("pointercancel", clear, opts);
    document.addEventListener("scroll", clear, opts);
    return () => {
      clear();
      document.removeEventListener("pointerdown", down); document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", clear); document.removeEventListener("pointercancel", clear);
      document.removeEventListener("scroll", clear);
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ adminId, password, key }) });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) { setAdminId(""); setPassword(""); setKey(""); setStage("panel"); } else setErr(j.error ?? "Failed");
  }

  if (stage === "closed") return null;
  if (stage === "panel") return <AdminPanel onClose={() => setStage("closed")} />;
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-brand-900/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Admin access" data-no-admin>
      <form onSubmit={submit} className="lp-pop card w-full max-w-sm p-6 shadow-lift sm:p-7" autoComplete="off">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-800 text-accent-300"><ShieldCheck className="h-6 w-6" /></span>
          <div><h2 className="text-xl font-semibold leading-tight">Admin access</h2><p className="text-xs text-ink-mute">Restricted area. All sign-ins are logged.</p></div>
        </div>
        <div className="mt-6 space-y-4">
          <div><label className="label" htmlFor="aid">Admin ID</label>
            <input id="aid" type="text" autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false} className="input" value={adminId} onChange={(e) => setAdminId(e.target.value)} /></div>
          <div><label className="label" htmlFor="apw">Admin password</label>
            <PasswordInput id="apw" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          <div><label className="label" htmlFor="akey">Admin key</label>
            <PasswordInput id="akey" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} /></div>
        </div>
        {err && <p className="mt-4 flex items-start gap-2 rounded-xl border border-bad/20 bg-bad-soft px-3.5 py-3 text-sm text-bad" role="alert"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{err}</span></p>}
        <div className="mt-6 flex gap-2.5">
          <LoadingButton className="btn-primary flex-1 py-2.5" loading={busy} loadingText="Verifying" disabled={!adminId || !password || !key}>Sign in</LoadingButton>
          <button type="button" className="btn-outline" onClick={() => { setStage("closed"); setAdminId(""); setPassword(""); setKey(""); setErr(""); }}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
