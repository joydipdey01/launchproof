"use client";
import { useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import { LOCALES } from "@/lib/i18n/dict";

export default function LangSwitcher() {
  const { locale } = useI18n();
  const router = useRouter();
  async function change(code: string) {
    await fetch("/api/locale", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale: code }) });
    router.refresh();
  }
  return (
    <label className="relative inline-flex items-center">
      <Globe className="pointer-events-none absolute left-2.5 h-4 w-4 text-brand-500" aria-hidden />
      <span className="sr-only">Language</span>
      <select value={locale} onChange={(e) => change(e.target.value)}
        className="appearance-none rounded-lg border border-brand-200 bg-white py-1.5 pl-8 pr-3 text-sm font-medium text-brand-800 hover:border-brand-300 focus:outline-none focus:ring-2 focus:ring-brand-200">
        {LOCALES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
      </select>
    </label>
  );
}
