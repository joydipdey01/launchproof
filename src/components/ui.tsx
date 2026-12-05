"use client";
import { forwardRef, useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ClipboardEvent, type KeyboardEvent } from "react";
import { Eye, EyeOff } from "lucide-react";

/** Small, crisp loading spinner (replaces the old "..." text). */
export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; loadingText?: string };
/** Button with a built-in spinner. The label stays visible, so the button never turns into a blank "..." bar. */
export function LoadingButton({ loading = false, loadingText, children, className = "btn-primary", disabled, ...rest }: BtnProps) {
  return (
    <button {...rest} disabled={disabled || loading} aria-busy={loading} className={`${className} ${loading ? "!cursor-wait" : ""}`}>
      {loading && <Spinner />}
      <span>{loading && loadingText ? loadingText : children}</span>
    </button>
  );
}

type PwProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { showLabel?: string; hideLabel?: string; wrapperClassName?: string };
/** Password field with an eye button to show / hide what you typed. */
export const PasswordInput = forwardRef<HTMLInputElement, PwProps>(function PasswordInput({ className = "", wrapperClassName = "", showLabel = "Show password", hideLabel = "Hide password", ...rest }, ref) {
  const [show, setShow] = useState(false);
  return (
    <div className={`relative ${wrapperClassName}`}>
      <input ref={ref} {...rest} type={show ? "text" : "password"} className={`input pr-11 ${className}`} />
      <button type="button" tabIndex={-1} onClick={() => setShow((s) => !s)} aria-label={show ? hideLabel : showLabel} aria-pressed={show}
        className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-ink-mute transition hover:bg-brand-50 hover:text-brand-800">
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
});

/** One-time-code entry: separate boxes, paste support, auto-advance, backspace goes back. */
export function OtpInput({ value, onChange, length = 6, disabled, autoFocus = true }: { value: string; onChange: (v: string) => void; length?: number; disabled?: boolean; autoFocus?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => { if (autoFocus) refs.current[0]?.focus(); }, [autoFocus]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");
  const set = (next: string) => onChange(next.replace(/\D/g, "").slice(0, length));
  function onKey(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[i] && i > 0) { e.preventDefault(); set(value.slice(0, i - 1)); refs.current[i - 1]?.focus(); }
    if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < length - 1) refs.current[i + 1]?.focus();
  }
  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    const t = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!t) return;
    e.preventDefault(); set(t); refs.current[Math.min(t.length, length - 1)]?.focus();
  }
  return (
    <div className="flex justify-center gap-2 sm:gap-2.5" role="group" aria-label="Verification code">
      {digits.map((d, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} value={d} disabled={disabled} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} maxLength={1}
          aria-label={`Digit ${i + 1}`}
          onChange={(e) => { const c = e.target.value.replace(/\D/g, ""); if (!c) return; const arr = digits.slice(); arr[i] = c.slice(-1); set(arr.join("")); if (i < length - 1) refs.current[i + 1]?.focus(); }}
          onKeyDown={(e) => onKey(i, e)} onPaste={onPaste} onFocus={(e) => e.target.select()}
          className="h-12 w-10 rounded-xl border border-brand-200 bg-white text-center font-display text-xl font-semibold text-brand-900 shadow-soft transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:opacity-60 sm:h-14 sm:w-12 sm:text-2xl" />
      ))}
    </div>
  );
}

/** Counts down from `seconds`; returns the remaining time and a restart function. */
export function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  return { left, restart: () => setLeft(seconds) };
}
