"use client";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X, Send, RotateCcw, Bot, Mic, Volume2, VolumeX, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import { Spinner } from "@/components/ui";

type Msg = { role: "user" | "assistant"; content: string; error?: boolean; fresh?: boolean };
type Mode = "guide" | "advisor";

const CHIPS: Record<Mode, Record<"en" | "bn" | "hi", string[]>> = {
  guide: {
    en: ["How do I pre-book a product?", "How do I list my product?", "How do I report a problem?"],
    bn: ["কীভাবে প্রি-বুক করব?", "কীভাবে আমার পণ্য লিস্ট করব?", "সমস্যা কীভাবে রিপোর্ট করব?"],
    hi: ["प्री-बुक कैसे करूँ?", "अपना प्रोडक्ट कैसे लिस्ट करूँ?", "समस्या की रिपोर्ट कैसे करूँ?"],
  },
  advisor: {
    en: ["How should I price my first batch?", "Help me plan my launch", "What licences do I need for food?"],
    bn: ["প্রথম ব্যাচের দাম কীভাবে ঠিক করব?", "লঞ্চ প্ল্যান করতে সাহায্য করুন", "খাবারের জন্য কী লাইসেন্স লাগে?"],
    hi: ["पहले बैच की कीमत कैसे तय करूँ?", "लॉन्च प्लान करने में मदद करें", "खाने के लिए कौन-सा लाइसेंस चाहिए?"],
  },
};

const VOICE_LANG = { en: "en-IN", bn: "bn-IN", hi: "hi-IN" } as const;
const plain = (t: string) => t.replace(/[*_`#>]/g, "").replace(/\s+/g, " ").trim();

/** Minimal, safe markdown: **bold**, `code`, bullet and numbered lists. Everything is rendered as React text (no HTML injection). */
function inline(s: string) {
  return s.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) =>
    p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong>
    : p.startsWith("`") && p.endsWith("`") && p.length > 2 ? <code key={i} className="rounded bg-black/5 px-1 py-0.5 text-[0.85em]">{p.slice(1, -1)}</code>
    : <Fragment key={i}>{p}</Fragment>);
}
function Markdown({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  const st: { ordered: boolean; items: string[] } = { ordered: false, items: [] };
  const flush = () => {
    if (st.items.length === 0) return;
    const Tag = st.ordered ? "ol" : "ul";
    out.push(<Tag key={out.length} className={`my-1.5 space-y-1 pl-5 ${st.ordered ? "list-decimal" : "list-disc"} marker:text-ink-mute`}>{st.items.map((it, i) => <li key={i}>{inline(it)}</li>)}</Tag>);
    st.items = [];
  };
  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const line = raw.trimEnd();
    const ul = line.match(/^\s*[-*•]\s+(.*)$/); const ol = line.match(/^\s*\d+[.)]\s+(.*)$/); const h = line.match(/^#{1,4}\s+(.*)$/);
    const li = ul ?? ol;
    if (li) { const ordered = !!ol && !ul; if (st.items.length && st.ordered !== ordered) flush(); st.ordered = ordered; st.items.push(li[1]); continue; }
    flush();
    if (!line.trim()) { out.push(<div key={out.length} className="h-2" />); continue; }
    out.push(<p key={out.length} className={h ? "mt-1 font-semibold" : ""}>{inline(h ? h[1] : line)}</p>);
  }
  flush();
  return <div className="space-y-0.5 leading-relaxed">{out}</div>;
}

/** Reveals a fresh answer progressively, like the assistant is typing it. */
function Reveal({ text, onTick }: { text: string; onTick: () => void }) {
  const [n, setN] = useState(() => (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? text.length : 0));
  useEffect(() => {
    if (n >= text.length) return;
    const step = Math.max(3, Math.ceil(text.length / 110));
    const id = setTimeout(() => setN((v) => Math.min(text.length, v + step)), 16);
    return () => clearTimeout(id);
  }, [n, text]);
  useEffect(() => { onTick(); }, [n, onTick]);
  return <Markdown text={text.slice(0, n)} />;
}

export default function AiChat({ isFounder, loggedIn }: { isFounder: boolean; loggedIn: boolean }) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("guide");
  const [logs, setLogs] = useState<Record<Mode, Msg[]>>({ guide: [], advisor: [] });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [speak, setSpeak] = useState(false);
  const [note, setNote] = useState("");
  const [gate, setGate] = useState(false);
  const recRef = useRef<any>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const msgs = logs[mode];
  const showGate = !loggedIn && gate;
  // visitors without an account get 2 free questions (the server enforces this too; this only keeps the screen in sync)
  useEffect(() => { try { if (!loggedIn && Number(localStorage.getItem("lp_guest_q") || 0) >= 2) setGate(true); } catch { /* storage blocked */ } }, [loggedIn]);
  const toEnd = useCallback(() => { const el = scroller.current; if (el) el.scrollTop = el.scrollHeight; }, []);
  useEffect(() => { toEnd(); }, [logs, open, mode, busy, toEnd]);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [open]);

  const stopSpeaking = useCallback(() => { try { window.speechSynthesis?.cancel(); } catch { /* ignore */ } }, []);
  const say = useCallback((txt: string) => {
    try {
      if (!window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(plain(txt).slice(0, 1200));
      u.lang = VOICE_LANG[locale as "en" | "bn" | "hi"] ?? "en-IN";
      window.speechSynthesis.speak(u);
    } catch { /* ignore */ }
  }, [locale]);
  useEffect(() => { if (!open) { stopSpeaking(); recRef.current?.stop?.(); } }, [open, stopSpeaking]);
  useEffect(() => () => { stopSpeaking(); recRef.current?.abort?.(); }, [stopSpeaking]);

  function toggleMic() {
    setNote("");
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setNote(t("ai_no_voice")); return; }
    if (listening) { recRef.current?.stop(); return; }
    stopSpeaking();
    const r = new SR();
    r.lang = VOICE_LANG[locale as "en" | "bn" | "hi"] ?? "en-IN"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    let finalText = "";
    r.onresult = (e: any) => {
      let txt = ""; for (let i = 0; i < e.results.length; i++) txt += e.results[i][0].transcript;
      setText(txt); if (e.results[e.results.length - 1].isFinal) finalText = txt;
    };
    r.onerror = (e: any) => { setListening(false); if (e?.error === "not-allowed" || e?.error === "service-not-allowed") setNote(t("ai_mic_denied")); };
    r.onend = () => { setListening(false); if (finalText.trim()) ask(finalText); };
    recRef.current = r; setListening(true);
    try { r.start(); } catch { setListening(false); }
  }

  async function ask(raw: string) {
    const content = raw.trim();
    if (!content || busy || showGate) return;
    const m = mode;
    setNote(""); const next: Msg[] = [...logs[m].map((x) => ({ ...x, fresh: false })), { role: "user", content }];
    setLogs((l) => ({ ...l, [m]: next })); setText(""); setBusy(true);
    let reply: Msg;
    try {
      const r = await fetch("/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: m, locale, messages: next.slice(-10).map(({ role, content }) => ({ role, content })) }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401 && j.code === "signup_required") {
        setGate(true); setBusy(false);
        setLogs((l) => ({ ...l, [m]: next.slice(0, -1) })); // the question was not answered: drop it
        try { localStorage.setItem("lp_guest_q", "2"); } catch { /* ignore */ }
        return;
      }
      reply = r.ok && j.reply ? { role: "assistant", content: j.reply, fresh: true } : { role: "assistant", content: j.error ?? t("c_error"), error: true };
      if (r.ok && !loggedIn) {
        try { const n = Number(localStorage.getItem("lp_guest_q") || 0) + 1; localStorage.setItem("lp_guest_q", String(n)); if (n >= 2) setGate(true); } catch { setGate(true); }
      }
    } catch { reply = { role: "assistant", content: t("c_error"), error: true }; }
    setLogs((l) => ({ ...l, [m]: [...next, reply] })); setBusy(false);
    if (speak && !reply.error) say(reply.content);
  }

  return (
    <div data-no-admin>
      {!open && (
        <button onClick={() => setOpen(true)} aria-label={t("ai_launcher")}
          className="group fixed bottom-4 right-4 z-40 flex items-center gap-3 rounded-full border border-sand-200 bg-white py-2 pl-2 pr-2 shadow-lift transition hover:-translate-y-0.5 sm:bottom-6 sm:right-6 sm:pr-5">
          <span className="relative grid h-12 w-12 place-items-center rounded-full bg-brand-800 text-white transition group-hover:bg-brand-700">
            <Bot className="h-6 w-6" />
            <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-white"><span className="lp-ping absolute inset-0 rounded-full bg-emerald-400/60" /></span>
          </span>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-[15px] font-semibold text-brand-900">{t("ai_launcher")}</span>
            <span className="mt-0.5 block text-xs text-ink-mute">{t("ai_langs")}</span>
          </span>
        </button>
      )}
      {open && (
        <div className="lp-pop fixed inset-x-2 bottom-2 z-50 flex h-[36rem] max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-sand-200 bg-sand-50 shadow-lift sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[25rem]" role="dialog" aria-label={t("ai_title")}>
          <div className="flex items-center gap-3 bg-brand-800 px-4 py-3 text-white">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10"><Bot className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-sans text-[15px] font-semibold leading-tight">{t("ai_title")}</p>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-brand-200"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />{t("ai_online")}</p>
            </div>
            <button onClick={() => { setSpeak((v) => { if (v) stopSpeaking(); return !v; }); }} aria-pressed={speak} aria-label={speak ? t("ai_read_off") : t("ai_read_on")} title={speak ? t("ai_read_off") : t("ai_read_on")}
              className={`grid h-8 w-8 place-items-center rounded-lg transition hover:bg-white/10 ${speak ? "bg-white/15 text-white" : "text-brand-200 hover:text-white"}`}>{speak ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}</button>
            <button onClick={() => { stopSpeaking(); setLogs((l) => ({ ...l, [mode]: [] })); setNote(""); }} disabled={busy || msgs.length === 0} aria-label={t("ai_reset")} title={t("ai_reset")} className="grid h-8 w-8 place-items-center rounded-lg text-brand-200 transition hover:bg-white/10 hover:text-white disabled:opacity-40"><RotateCcw className="h-4 w-4" /></button>
            <button onClick={() => setOpen(false)} aria-label={t("c_close")} className="grid h-8 w-8 place-items-center rounded-lg text-brand-200 transition hover:bg-white/10 hover:text-white"><X className="h-[18px] w-[18px]" /></button>
          </div>
          {!loggedIn && (
            <div className="flex items-center gap-3 border-b border-brand-100 bg-brand-50 px-4 py-2.5">
              <Sparkles className="h-5 w-5 shrink-0 text-brand-600" />
              <div className="min-w-0 flex-1 leading-tight"><p className="truncate text-sm font-semibold text-brand-900">{t("ai_promo_t")}</p><p className="truncate text-xs text-ink-soft">{t("ai_promo_d")}</p></div>
              <Link href="/auth/signup" onClick={() => setOpen(false)} className="btn-primary btn-sm shrink-0">{t("nav_signup")}</Link>
            </div>
          )}
          {isFounder && (
            <div className="grid grid-cols-2 gap-1 border-b border-sand-200 bg-sand-100 p-1.5">
              {(["guide", "advisor"] as const).map((k) => (
                <button key={k} onClick={() => setMode(k)} className={`rounded-lg py-1.5 text-xs font-semibold transition ${mode === k ? "bg-white text-brand-900 shadow-soft" : "text-brand-600 hover:text-brand-900"}`}>{k === "guide" ? t("ai_guide") : t("ai_advisor")}</button>
              ))}
            </div>
          )}
          <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm" aria-live="polite">
            <div className="max-w-[90%] rounded-2xl rounded-tl-md border border-sand-200 bg-white px-4 py-3 leading-relaxed text-ink shadow-soft">{mode === "guide" ? t("ai_hello_guide") : t("ai_hello_advisor")}</div>
            {msgs.length === 0 && !showGate && (
              <div className="flex flex-wrap gap-2 pt-1">
                {CHIPS[mode][locale as "en" | "bn" | "hi"].map((c) => <button key={c} onClick={() => ask(c)} className="rounded-full border border-sand-300 bg-white px-3.5 py-1.5 text-left text-[13px] text-brand-800 transition hover:border-brand-400 hover:bg-brand-50">{c}</button>)}
              </div>
            )}
            {msgs.map((m, i) => m.role === "user" ? (
              <div key={i} className="lp-pop ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-md bg-brand-800 px-3.5 py-2.5 text-white">{m.content}</div>
            ) : (
              <div key={i} className={`lp-pop max-w-[92%] break-words rounded-2xl rounded-tl-md border px-4 py-3 shadow-soft ${m.error ? "border-bad/20 bg-bad-soft text-bad" : "border-sand-200 bg-white text-ink"}`}>
                {m.fresh && i === msgs.length - 1 ? <Reveal text={m.content} onTick={toEnd} /> : <Markdown text={m.content} />}
              </div>
            ))}
            {showGate && (
              <div className="lp-pop rounded-2xl border border-brand-200 bg-white p-4 text-center shadow-soft" data-no-admin>
                <Sparkles className="mx-auto h-6 w-6 text-brand-600" />
                <p className="mt-2 text-sm font-semibold text-brand-900">{t("ai_gate_t")}</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">{t("ai_gate_d")}</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Link href="/auth/signup" onClick={() => setOpen(false)} className="btn-primary btn-sm">{t("nav_signup")}</Link>
                  <Link href="/auth/login" onClick={() => setOpen(false)} className="btn-outline btn-sm">{t("nav_login")}</Link>
                </div>
              </div>
            )}
            {busy && (
              <div className="lp-pop inline-flex items-center gap-2.5 rounded-2xl rounded-tl-md border border-sand-200 bg-white px-3.5 py-2.5 shadow-soft" role="status">
                <span className="lp-shimmer-text text-sm font-medium">{t("ai_thinking")}</span>
                <span className="flex items-center gap-1 text-accent-500" aria-hidden="true"><i className="lp-think-dot" /><i className="lp-think-dot" /><i className="lp-think-dot" /></span>
              </div>
            )}
          </div>
          {note && <p className="border-t border-bad/10 bg-bad-soft px-4 py-2 text-xs text-bad" role="alert">{note}</p>}
          {!showGate && <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="flex items-center gap-2 border-t border-sand-200 bg-white p-3">
            <input className="input !rounded-xl" value={text} onChange={(e) => setText(e.target.value)} placeholder={listening ? t("ai_listening") : t("ai_ph")} maxLength={1500} aria-label={t("ai_ph")} />
            <button type="button" onClick={toggleMic} aria-pressed={listening} aria-label={listening ? t("ai_stop") : t("ai_mic")} title={listening ? t("ai_stop") : t("ai_mic")}
              className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition ${listening ? "border-bad bg-bad text-white" : "border-sand-300 bg-white text-brand-700 hover:bg-brand-50"}`}>
              {listening && <span className="lp-ping absolute inset-0 rounded-xl bg-bad/40" aria-hidden="true" />}
              <Mic className="relative h-[18px] w-[18px]" />
            </button>
            <button className="btn-primary h-10 w-10 shrink-0 !rounded-xl !p-0" disabled={busy || !text.trim()} aria-label={t("c_send")}>{busy ? <Spinner /> : <Send className="h-4 w-4" />}</button>
          </form>}
        </div>
      )}
    </div>
  );
}
