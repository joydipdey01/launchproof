import Link from "next/link";
import { Logo } from "./Logo";
import { getT } from "@/lib/i18n";

export default function Footer() {
  const { t } = getT();
  return (
    <footer className="mt-20 bg-brand-900 text-brand-200">
      <div className="wrap grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-brand-300">{t("f_about")}</p>
          <p className="mt-3 text-sm text-brand-400">{t("tagline")}</p>
        </div>
        <div>
          <h3 className="font-sans text-sm font-semibold text-white">LaunchProof</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/explore">{t("nav_explore")}</Link></li>
            <li><Link className="hover:text-white" href="/auth/signup">{t("nav_signup")}</Link></li>
            <li><Link className="hover:text-white" href="/auth/login">{t("nav_login")}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-sans text-sm font-semibold text-white">{t("f_legal")}</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/legal/privacy">{t("f_privacy")}</Link></li>
            <li><Link className="hover:text-white" href="/legal/cookies">{t("f_cookies")}</Link></li>
            <li><Link className="hover:text-white" href="/legal/terms">{t("f_terms")}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-brand-700">
        <div className="wrap flex flex-col gap-2 py-5 text-xs text-brand-400 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Joydip Dey. {t("f_rights")}</p>
          <p>LaunchProof · Team NexaForge</p>
        </div>
      </div>
    </footer>
  );
}
