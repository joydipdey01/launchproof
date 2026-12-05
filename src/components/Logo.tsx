/** LaunchProof mark: a check ("proof") that lifts off like a rocket trail, with a spark. */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id="lpBg" x1="4" y1="2" x2="36" y2="40" gradientUnits="userSpaceOnUse"><stop stopColor="#33466F" /><stop offset="1" stopColor="#141D33" /></linearGradient>
        <linearGradient id="lpCk" x1="10" y1="28" x2="30" y2="12" gradientUnits="userSpaceOnUse"><stop stopColor="#E39B31" /><stop offset="1" stopColor="#FBD38A" /></linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#lpBg)" />
      <rect x=".5" y=".5" width="39" height="39" rx="10.5" fill="none" stroke="#fff" strokeOpacity=".12" />
      <path d="M11 22.5 17.2 28.7 28.5 14" fill="none" stroke="url(#lpCk)" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30.6 7.2c.3 1.9.9 2.5 2.8 2.8-1.9.3-2.5.9-2.8 2.8-.3-1.9-.9-2.5-2.8-2.8 1.9-.3 2.5-.9 2.8-2.8Z" fill="#FDEBC8" />
    </svg>
  );
}

export function Logo({ light = false, size = 36 }: { light?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className={`font-display text-[1.35rem] font-semibold leading-none tracking-tight ${light ? "text-white" : "text-brand-900"}`}>
        Launch<span className={light ? "text-accent-300" : "text-accent-600"}>Proof</span>
      </span>
    </span>
  );
}
