import Link from "next/link";
import { Search } from "lucide-react";
import { getT } from "@/lib/i18n";
import { loadCards } from "@/lib/products";
import ProductCard from "@/components/ProductCard";
import { CATEGORIES } from "@/lib/constants";
import type { Messages } from "@/lib/i18n/dict";

export const metadata = { title: "Explore early products" };
export const dynamic = "force-dynamic";

export default async function Explore({ searchParams }: { searchParams: { q?: string; cat?: string; sort?: string } }) {
  const { t } = getT();
  const cat = CATEGORIES.includes(searchParams.cat as any) ? searchParams.cat : undefined;
  const cards = await loadCards({ q: searchParams.q, cat, sort: searchParams.sort });
  const qs = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const m = { q: searchParams.q, cat, sort: searchParams.sort, ...o };
    Object.entries(m).forEach(([k, v]) => v && p.set(k, v));
    return `/explore?${p.toString()}`;
  };
  return (
    <div className="wrap py-10">
      <h1 className="text-3xl sm:text-4xl">{t("ex_title")}</h1>
      <form className="mt-6 flex flex-col gap-3 sm:flex-row" action="/explore">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
          <input name="q" defaultValue={searchParams.q} placeholder={t("ex_search")} className="input pl-9" />
        </div>
        {cat && <input type="hidden" name="cat" value={cat} />}
        <select name="sort" defaultValue={searchParams.sort ?? "new"} className="input sm:w-48">
          <option value="new">{t("ex_new")}</option><option value="rated">{t("ex_rated")}</option><option value="low">{t("ex_low")}</option>
        </select>
        <button className="btn-primary">{t("ex_search")}</button>
      </form>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href={qs({ cat: undefined })} className={!cat ? "badge-info !bg-brand-800 !text-white" : "badge-info"}>{t("ex_all")}</Link>
        {CATEGORIES.map((c) => <Link key={c} href={qs({ cat: c })} className={cat === c ? "badge-info !bg-brand-800 !text-white" : "badge-info"}>{t(`cat_${c}` as keyof Messages)}</Link>)}
      </div>
      {cards.length === 0 ? <p className="mt-12 text-center text-ink-soft">{t("ex_empty")}</p> : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((p) => <ProductCard key={p.id} p={p} catLabel={t(`cat_${p.category}` as keyof Messages)} left={t("p_left")} />)}
        </div>
      )}
    </div>
  );
}
