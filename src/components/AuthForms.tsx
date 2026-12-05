"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Mail, MailCheck, Store, ShoppingBag, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/provider";
import { signupSchema, checkPassword } from "@/lib/validation";
import { LoadingButton, OtpInput, PasswordInput, useCountdown } from "@/components/ui";

const OTP_LENGTH = Math.min(10, Math.max(6, Number(process.env.NEXT_PUBLIC_OTP_LENGTH) || 6)); // must equal "Email OTP Length" in Supabase
const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard");

function ErrorNote({ children }: { children: React.ReactNode }) {
  return <p className="flex items-start gap-2 rounded-xl border border-bad/20 bg-bad-soft px-3.5 py-3 text-sm text-bad" role="alert"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{children}</span></p>;
}

function Shell({ title, sub, children, wide = false }: { title: string; sub?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`card mx-auto w-full ${wide ? "max-w-lg" : "max-w-md"} p-6 sm:p-8`}>
      <h1 className="text-[1.75rem] font-semibold leading-tight sm:text-3xl">{title}</h1>
      {sub && <p className="mt-1.5 text-sm text-ink-soft">{sub}</p>}
      <div className="mt-6">{children}</div>
    </div>
  );
}

/** Step 2 (shared by sign-up and log-in): enter the code that was emailed. */
function VerifyStep({ email, onVerify, onResend, onBack, busy, err }: { email: string; onVerify: (code: string) => void; onResend: () => Promise<void>; onBack: () => void; busy: boolean; err: string }) {
  const { t } = useI18n();
  const [code, setCode] = useState("");
  const { left, restart } = useCountdown(45);
  const [sending, setSending] = useState(false);
  useEffect(() => { if (code.length === OTP_LENGTH && !busy) onVerify(code); /* eslint-disable-next-line */ }, [code]);
  useEffect(() => { if (err) setCode(""); }, [err]);
  return (
    <div className="card mx-auto w-full max-w-md p-6 text-center sm:p-8">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-8 ring-brand-50/60"><MailCheck className="h-7 w-7" /></span>
      <h1 className="mt-5 text-2xl font-semibold sm:text-[1.75rem]">{t("a_code_title")}</h1>
      <p className="mt-2 text-sm text-ink-soft">{t("a_code_sent")}</p>
      <p className="mt-0.5 break-all text-sm font-semibold text-brand-900">{email}</p>
      <p className="mx-auto mt-3 max-w-xs rounded-lg bg-accent-50 px-3 py-2 text-xs text-accent-700">{t("a_spam")}</p>
      <form className="mt-6 space-y-5" onSubmit={(e) => { e.preventDefault(); if (code.length === OTP_LENGTH) onVerify(code); }}>
        <OtpInput value={code} onChange={setCode} length={OTP_LENGTH} disabled={busy} />
        {err && <ErrorNote>{err}</ErrorNote>}
        <LoadingButton className="btn-primary w-full py-3" loading={busy} loadingText={t("a_verifying")} disabled={code.length !== OTP_LENGTH}>{t("a_verify")}</LoadingButton>
      </form>
      <div className="mt-5 flex flex-col items-center gap-2 text-sm">
        {left > 0 ? <span className="text-ink-mute">{t("a_resend_in")} {left}s</span> : (
          <button type="button" disabled={sending} onClick={async () => { setSending(true); await onResend(); setSending(false); restart(); }} className="font-semibold text-brand-700 hover:underline disabled:opacity-60">{t("a_resend")}</button>
        )}
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-ink-soft hover:text-brand-800"><ArrowLeft className="h-3.5 w-3.5" />{t("a_change_email")}</button>
      </div>
    </div>
  );
}

function friendly(message: string, status: number | undefined, t: (k: any) => string) {
  if (status === 429 || /rate limit|too many|seconds/i.test(message)) return t("a_rate");
  if (/expired|invalid|token/i.test(message)) return t("a_code_bad");
  return message;
}

/** Full page navigation: guarantees the next page is rendered with the fresh login cookies (never a cached "logged-out" copy). */
const go = (path: string) => window.location.assign(path);

export function LoginForm() {
  const { t } = useI18n();
  const sp = useSearchParams();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [verify, setVerify] = useState(false); // account exists but the email was never verified

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (!error) { go(safeNext(sp.get("next"))); return; }
    if (/not confirmed/i.test(error.message)) {
      await createClient().auth.resend({ type: "signup", email: email.trim() });
      setVerify(true); setErr(t("a_unverified"));
    } else setErr(error.status === 429 ? t("a_rate") : /invalid login/i.test(error.message) ? t("a_bad_login") : friendly(error.message, error.status, t));
    setBusy(false);
  }
  async function verifyCode(code: string) {
    setBusy(true); setErr("");
    const { error } = await createClient().auth.verifyOtp({ email: email.trim(), token: code, type: "signup" });
    if (error) { setErr(friendly(error.message, error.status, t)); setBusy(false); return; }
    go(safeNext(sp.get("next")));
  }
  if (verify) return <VerifyStep email={email.trim()} onVerify={verifyCode} busy={busy} err={err} onBack={() => { setVerify(false); setErr(""); }}
    onResend={async () => { const { error } = await createClient().auth.resend({ type: "signup", email: email.trim() }); setErr(error ? friendly(error.message, error.status, t) : ""); }} />;

  return (
    <Shell title={t("a_login")} sub={t("a_login_sub")}>
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label" htmlFor="em">{t("a_email")}</label>
          <div className="relative"><Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
            <input id="em" type="email" required autoFocus autoComplete="email" autoCapitalize="none" className="input pl-10" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></div></div>
        <div>
          <div className="flex items-center justify-between"><label className="label" htmlFor="pw">{t("a_password")}</label>
            <Link href="/auth/forgot" className="mb-1.5 text-xs font-semibold text-brand-700 hover:underline">{t("a_forgot")}</Link></div>
          <PasswordInput id="pw" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} showLabel={t("a_show")} hideLabel={t("a_hide")} />
        </div>
        {err && <ErrorNote>{err}</ErrorNote>}
        <LoadingButton className="btn-primary w-full py-3" loading={busy} loadingText={t("a_signing")}>{t("a_login")}</LoadingButton>
      </form>
      <p className="mt-6 text-center text-sm text-ink-soft">{t("a_none")} <Link href="/auth/signup" className="font-semibold text-brand-700 hover:underline">{t("nav_signup")}</Link></p>
    </Shell>
  );
}

/** Forgot password: email -> code from the email -> choose a new password -> logged in. */
export function ForgotForm() {
  const { t } = useI18n();
  const [step, setStep] = useState<"email" | "code" | "new">("email");
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [pw2, setPw2] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const addr = email.trim();

  async function sendCode() {
    const { error } = await createClient().auth.resetPasswordForEmail(addr);
    if (error) throw error;
  }
  async function submitEmail(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { await sendCode(); setStep("code"); } catch (x: any) { setErr(friendly(String(x?.message ?? ""), x?.status, t)); }
    setBusy(false);
  }
  async function verify(code: string) {
    setBusy(true); setErr("");
    const { error } = await createClient().auth.verifyOtp({ email: addr, token: code, type: "recovery" });
    if (error) { setErr(friendly(error.message, error.status, t)); setBusy(false); return; }
    setStep("new"); setBusy(false);
  }
  async function savePassword(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (checkPassword(pw)) { setErr(t("a_pw_short")); return; }
    if (pw !== pw2) { setErr(t("a_mismatch")); return; }
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password: pw });
    if (error) { setErr(/same|different/i.test(error.message) ? error.message : friendly(error.message, error.status, t)); setBusy(false); return; }
    go("/dashboard");
  }

  if (step === "code") return <VerifyStep email={addr} onVerify={verify} busy={busy} err={err} onBack={() => { setStep("email"); setErr(""); }}
    onResend={async () => { try { await sendCode(); setErr(""); } catch (x: any) { setErr(friendly(String(x?.message ?? ""), x?.status, t)); } }} />;

  if (step === "new") {
    const mismatch = pw2.length > 0 && pw !== pw2;
    return (
      <Shell title={t("a_new_pw")} sub={t("a_pw_rule")}>
        <form onSubmit={savePassword} className="space-y-4">
          <div><label className="label" htmlFor="np1">{t("a_new_pw")}</label><PasswordInput id="np1" required autoFocus autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} showLabel={t("a_show")} hideLabel={t("a_hide")} /></div>
          <div><label className="label" htmlFor="np2">{t("a_confirm")}</label><PasswordInput id="np2" required autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} showLabel={t("a_show")} hideLabel={t("a_hide")} className={mismatch ? "!border-bad" : ""} /></div>
          {err && <ErrorNote>{err}</ErrorNote>}
          <LoadingButton className="btn-primary w-full py-3" loading={busy} loadingText={t("a_setting")}>{t("a_set_pw")}</LoadingButton>
        </form>
      </Shell>
    );
  }
  return (
    <Shell title={t("a_forgot_t")} sub={t("a_forgot_sub")}>
      <form onSubmit={submitEmail} className="space-y-4">
        <div><label className="label" htmlFor="fe">{t("a_email")}</label>
          <div className="relative"><Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
            <input id="fe" type="email" required autoFocus autoComplete="email" autoCapitalize="none" className="input pl-10" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></div></div>
        {err && <ErrorNote>{err}</ErrorNote>}
        <LoadingButton className="btn-primary w-full py-3" loading={busy} loadingText={t("a_sending")}>{t("a_send_code")}</LoadingButton>
      </form>
      <p className="mt-6 text-center text-sm"><Link href="/auth/login" className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:underline"><ArrowLeft className="h-3.5 w-3.5" />{t("a_back_login")}</Link></p>
    </Shell>
  );
}

export function SignupForm() {
  const { t } = useI18n();
  const [role, setRole] = useState<"buyer" | "founder">("buyer");
  const [f, setF] = useState({ full_name: "", company: "", email: "", password: "", confirm: "" });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [step, setStep] = useState<"form" | "code">("form");
  const email = f.email.trim();

  async function signUp() {
    const { data, error } = await createClient().auth.signUp({
      email, password: f.password,
      options: { data: { role, full_name: f.full_name.trim(), company: role === "founder" ? f.company.trim() : "" } },
    });
    if (error) throw error;
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new Error("EXISTS");
    return data;
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    const parsed = signupSchema.safeParse({ role, ...f, email });
    if (!parsed.success) { setErr(parsed.error.issues[0].message === "Passwords do not match." ? t("a_mismatch") : parsed.error.issues[0].message); return; }
    setBusy(true);
    try {
      const data = await signUp();
      if (data.session) { go("/dashboard"); return; } // project has email confirmation switched off
      setStep("code");
    } catch (x: any) {
      const m = String(x?.message ?? "");
      setErr(m === "EXISTS" || /already|registered/i.test(m) ? t("a_exists") : friendly(m, x?.status, t));
    }
    setBusy(false);
  }
  async function verify(code: string) {
    setBusy(true); setErr("");
    const { error } = await createClient().auth.verifyOtp({ email, token: code, type: "signup" });
    if (error) { setErr(friendly(error.message, error.status, t)); setBusy(false); return; }
    go("/dashboard");
  }

  if (step === "code") return <VerifyStep email={email} onVerify={verify} busy={busy} err={err} onBack={() => { setStep("form"); setErr(""); }}
    onResend={async () => { const { error } = await createClient().auth.resend({ type: "signup", email }); setErr(error ? friendly(error.message, error.status, t) : ""); }} />;

  const opt = (r: "buyer" | "founder", Icon: typeof Store, title: string, desc: string) => (
    <button type="button" onClick={() => setRole(r)} aria-pressed={role === r}
      className={`flex-1 rounded-xl border-2 p-4 text-left transition ${role === r ? "border-brand-700 bg-brand-50 shadow-soft" : "border-sand-200 bg-white hover:border-brand-300"}`}>
      <Icon className={`h-5 w-5 ${role === r ? "text-brand-700" : "text-ink-mute"}`} /><p className="mt-2 text-sm font-semibold text-brand-900">{title}</p><p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{desc}</p>
    </button>
  );
  const mismatch = f.confirm.length > 0 && f.password !== f.confirm;
  return (
    <Shell title={t("a_signup")} sub={t("a_signup_sub")} wide>
      <form onSubmit={submit} className="space-y-4">
        <div><p className="label">{t("a_role")}</p><div className="flex flex-col gap-3 sm:flex-row">{opt("buyer", ShoppingBag, t("a_buyer"), t("a_buyer_d"))}{opt("founder", Store, t("a_founder"), t("a_founder_d"))}</div></div>
        <div><label className="label" htmlFor="fn">{t("a_name")}</label><input id="fn" required autoComplete="name" className="input" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></div>
        {role === "founder" && <div><label className="label" htmlFor="co">{t("a_company")}</label><input id="co" required className="input" value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} /></div>}
        <div><label className="label" htmlFor="em2">{t("a_email")}</label><input id="em2" type="email" required autoComplete="email" autoCapitalize="none" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="you@example.com" /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="pw2">{t("a_password")}</label>
            <PasswordInput id="pw2" required minLength={8} autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} showLabel={t("a_show")} hideLabel={t("a_hide")} /></div>
          <div><label className="label" htmlFor="pw3">{t("a_confirm")}</label>
            <PasswordInput id="pw3" required autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} showLabel={t("a_show")} hideLabel={t("a_hide")}
              aria-invalid={mismatch} className={mismatch ? "!border-bad focus:!ring-bad/20" : ""} /></div>
        </div>
        <p className={`-mt-1 text-xs ${mismatch ? "text-bad" : "text-ink-mute"}`}>{mismatch ? t("a_mismatch") : t("a_pw_rule")}</p>
        {err && <ErrorNote>{err}</ErrorNote>}
        <LoadingButton className="btn-accent w-full py-3" loading={busy} loadingText={t("a_creating")}>{t("nav_signup")}</LoadingButton>
        <p className="text-xs leading-relaxed text-ink-mute">{t("a_agree")}</p>
      </form>
      <p className="mt-5 text-center text-sm text-ink-soft">{t("a_have")} <Link href="/auth/login" className="font-semibold text-brand-700 hover:underline">{t("a_login")}</Link></p>
    </Shell>
  );
}
