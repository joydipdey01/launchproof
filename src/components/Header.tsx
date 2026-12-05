"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import LangSwitcher from "./LangSwitcher";
import NotificationBell from "./NotificationBell";
import { useI18n } from "@/lib/i18n/provider";
import { createClient } from "@/lib/supabase/client";

export default function Header({ user: serverUser }: { user: { id: string; name: string } | null }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(serverUser);
  useEffect(() => setUser(serverUser), [serverUser]);
  // Keep the buttons truthful even if the session ends in another tab or expires.
  useEffect(() => {
    const { data } = createClient().auth.onAuthStateChange((event) => { if (event === "SIGNED_OUT") setUser(null); });
    return () => data.subscription.unsubscribe();
  }, []);
  async function logout() {
    setOpen(false); setUser(null);
    try { await createClient().auth.signOut(); } catch { /* cookies are cleared below anyway */ }
    window.location.assign("/"); // full reload: no stale logged-in page can stay on screen
  }
  const links = [{ href: "/explore", label: t("nav_explore") }, { href: "/#how", label: t("nav_how") }];
  return (
    <header className="sticky top-0 z-40 border-b border-sand-200 bg-sand-50/90 backdrop-blur">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="LaunchProof home"><Logo /></Link>
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-100">{l.label}</Link>)}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <LangSwitcher />
          {user ? (
            <>
              <NotificationBell userId={user.id} />
              <Link href="/dashboard" prefetch={false} className="btn-primary btn-sm">{t("nav_dashboard")}</Link>
              <button onClick={logout} className="btn-ghost btn-sm">{t("nav_logout")}</button>
            </>
          ) : (
            <>
              <Link href="/auth/login" className="btn-ghost btn-sm">{t("nav_login")}</Link>
              <Link href="/auth/signup" className="btn-accent btn-sm">{t("nav_signup")}</Link>
            </>
          )}
        </div>
        <button className="rounded-lg p-2 text-brand-800 md:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
      {open && (
        <div className="border-t border-sand-200 bg-white px-4 pb-5 pt-3 md:hidden">
          <div className="flex flex-col gap-1">
            {links.map((l) => <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 font-medium text-brand-800 hover:bg-brand-50">{l.label}</Link>)}
            {user ? (
              <>
                <Link href="/dashboard" prefetch={false} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 font-medium text-brand-800 hover:bg-brand-50">{t("nav_dashboard")}</Link>
                <button onClick={logout} className="rounded-lg px-3 py-2.5 text-left font-medium text-bad hover:bg-bad-soft">{t("nav_logout")}</button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link href="/auth/login" onClick={() => setOpen(false)} className="btn-outline">{t("nav_login")}</Link>
                <Link href="/auth/signup" onClick={() => setOpen(false)} className="btn-accent">{t("nav_signup")}</Link>
              </div>
            )}
            <div className="mt-3"><LangSwitcher /></div>
          </div>
        </div>
      )}
    </header>
  );
}
