import { ShieldCheck, Star, ThumbsUp, ShoppingBag, TrendingUp } from "lucide-react";

/** Decorative "validation report" preview for the home page hero (no real data). */
export default function HeroVisual() {
  const R = 42, C = 2 * Math.PI * R, score = 86;
  const bars = [28, 36, 33, 48, 57, 66, 82];
  return (
    <div className="relative mx-auto w-full max-w-[26rem] pb-8 pt-6 lg:mx-0" aria-hidden="true">
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-accent-100/70 via-transparent to-brand-100/80 blur-2xl" />

      <div className="card relative overflow-hidden p-5 shadow-lift">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-mute">Validation report</p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-soft px-2.5 py-1 text-[11px] font-semibold text-ok"><span className="lp-pulse-dot h-1.5 w-1.5 rounded-full bg-ok" />Live demand</span>
        </div>

        <div className="mt-5 flex items-center gap-5">
          <div className="relative h-[7.5rem] w-[7.5rem] shrink-0">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
              <circle cx="50" cy="50" r={R} fill="none" stroke="#EBE3D4" strokeWidth="9" />
              <circle cx="50" cy="50" r={R} fill="none" stroke="url(#heroRing)" strokeWidth="9" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - score / 100)} className="lp-ring" />
              <defs><linearGradient id="heroRing" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#2F7D5B" /><stop offset="1" stopColor="#5DB58F" /></linearGradient></defs>
            </svg>
            <div className="absolute inset-0 grid place-items-center text-center"><div><p className="font-display text-3xl font-semibold leading-none text-brand-900">{score}</p><p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-ink-mute">Readiness</p></div></div>
          </div>
          <ul className="flex-1 space-y-2.5 text-sm">
            {[[Star, "4.7", "avg rating", "text-accent-500"], [ThumbsUp, "342", "upvotes", "text-brand-500"], [ShoppingBag, "128", "pre-bookings", "text-ok"]].map(([Icon, v, l, c]: any) => (
              <li key={l} className="flex items-center gap-2.5"><span className={`grid h-7 w-7 place-items-center rounded-lg bg-sand-100 ${c}`}><Icon className="h-3.5 w-3.5" /></span><span className="font-semibold text-brand-900">{v}</span><span className="text-ink-mute">{l}</span></li>
            ))}
          </ul>
        </div>

        <div className="mt-5 rounded-xl bg-sand-50 p-3.5">
          <div className="flex items-center justify-between text-xs"><span className="font-medium text-brand-800">Pre-bookings this week</span><span className="inline-flex items-center gap-1 font-semibold text-ok"><TrendingUp className="h-3.5 w-3.5" />+38%</span></div>
          <div className="mt-3 flex h-16 items-end gap-1.5">
            {bars.map((h, i) => <span key={i} style={{ height: `${h}%`, animationDelay: `${i * 70}ms` }} className={`lp-bar flex-1 rounded-t-md ${i === bars.length - 1 ? "bg-accent-400" : "bg-brand-200"}`} />)}
          </div>
          <div className="mt-1.5 flex justify-between text-[10px] text-ink-mute"><span>Mon</span><span>Sun</span></div>
        </div>
      </div>

      <div className="lp-float-a card absolute -right-2 top-0 flex items-center gap-2 px-3.5 py-2.5 shadow-lift sm:-right-6">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-ok-soft text-ok"><ShieldCheck className="h-4 w-4" /></span>
        <div><p className="text-xs font-semibold text-brand-900">Safety check passed</p><p className="text-[10px] text-ink-mute">Approved by AI + admin</p></div>
      </div>
      <div className="lp-float-b card absolute -left-2 bottom-0 flex items-center gap-2.5 px-3.5 py-2.5 shadow-lift sm:-left-6">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-800 text-xs font-bold text-white">AS</span>
        <div><p className="text-xs font-semibold text-brand-900">New pre-booking</p><p className="text-[10px] text-ink-mute">2 units · Kolkata · just now</p></div>
      </div>
    </div>
  );
}
