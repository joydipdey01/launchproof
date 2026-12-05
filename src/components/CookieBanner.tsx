"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/provider";

export default function CookieBanner() {
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(!document.cookie.includes("lp_cookie_ok=1")); }, []);
  if (!show) return null;
  return (
    <div className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-xl border border-sand-200 bg-white p-4 shadow-lift sm:left-4 sm:right-auto" role="dialog" aria-label="Cookies">
      <p className="text-sm text-ink-soft">{t("ck_text")} <Link href="/legal/cookies" className="font-medium text-brand-700 underline">{t("ck_more")}</Link></p>
      <button className="btn-primary btn-sm mt-3" onClick={() => { document.cookie = "lp_cookie_ok=1; path=/; max-age=31536000; samesite=lax"; setShow(false); }}>{t("ck_ok")}</button>
    </div>
  );
}
