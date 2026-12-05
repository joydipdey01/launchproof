import Link from "next/link";
import { ShieldCheck, Smartphone, Scale, Sparkles, ArrowRight, CheckCircle2, PackageCheck, Camera, Users } from "lucide-react";
import { getT } from "@/lib/i18n";
import { loadCards } from "@/lib/products";
import ProductCard from "@/components/ProductCard";
import HeroVisual from "@/components/HeroVisual";
import type { Messages } from "@/lib/i18n/dict";

export default async function Home() {
  const { t } = getT();
  const featured = await loadCards({ limit: 6 });
  const steps: [typeof Camera, keyof Messages, keyof Messages][] = [
    [Camera, "how1_t", "how1_d"], [Sparkles, "how2_t", "how2_d"], [Users, "how3_t", "how3_d"], [PackageCheck, "how4_t", "how4_d"],
  ];
  const trust: [typeof Scale, keyof Messages, keyof Messages][] = [
    [ShieldCheck, "trust_1", "trust_1d"], [Smartphone, "trust_2", "trust_2d"], [Scale, "trust_3", "trust_3d"],
  ];
  const faqs = [1, 2, 3, 4] as const;
  return (
    <>
      {/* hero */}
      <section className="grain relative overflow-hidden border-b border-sand-200">
        <div className="wrap grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-[1.15fr_.85fr]">
          <div className="rise">
            <span className="eyebrow">{t("hero_badge")}</span>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.1] sm:text-5xl lg:text-[3.4rem]">{t("hero_title")}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">{t("hero_sub")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/auth/signup" className="btn-primary btn-lg">{t("hero_cta1")} <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/explore" className="btn-outline btn-lg">{t("hero_cta2")}</Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-brand-700">
              {(["pill_free", "pill_half", "pill_langs"] as const).map((k) => <li key={k} className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-ok" />{t(k)}</li>)}
            </ul>
          </div>
          <div className="rise" style={{ animationDelay: ".1s" }}><HeroVisual /></div>
        </div>
      </section>

      {/* how */}
      <section id="how" className="section wrap scroll-mt-20">
        <h2 className="max-w-2xl text-3xl sm:text-4xl">{t("how_title")}</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([Icon, ti, de], i) => (
            <div key={ti} className="card p-6">
              <div className="flex items-center justify-between"><span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-800 text-white"><Icon className="h-5 w-5" /></span><span className="font-display text-3xl text-brand-200">0{i + 1}</span></div>
              <h3 className="mt-5 font-sans text-lg font-semibold">{t(ti)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t(de)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* audiences */}
      <section className="bg-brand-900 py-16 text-brand-100 sm:py-20">
        <div className="wrap grid gap-8 md:grid-cols-2">
          {[{ title: t("ff_title"), items: [t("ff_1"), t("ff_2"), t("ff_3")], cta: t("hero_cta1") }, { title: t("fb_title"), items: [t("fb_1"), t("fb_2"), t("fb_3")], cta: t("hero_cta2") }].map((c, i) => (
            <div key={i} className="rounded-2xl border border-brand-700 bg-brand-800/60 p-8">
              <h2 className="text-2xl text-white">{c.title}</h2>
              <ul className="mt-5 space-y-3">{c.items.map((x) => <li key={x} className="flex gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent-300" /><span>{x}</span></li>)}</ul>
              <Link href={i === 0 ? "/auth/signup" : "/explore"} className="btn-accent mt-7">{c.cta}</Link>
            </div>
          ))}
        </div>
      </section>

      {/* trust */}
      <section className="section wrap">
        <h2 className="text-3xl sm:text-4xl">{t("trust_title")}</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {trust.map(([Icon, ti, de]) => (
            <div key={ti} className="flex gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-100 text-accent-700"><Icon className="h-5 w-5" /></span>
              <div><h3 className="font-sans text-base font-semibold">{t(ti)}</h3><p className="mt-1 text-sm leading-relaxed text-ink-soft">{t(de)}</p></div>
            </div>
          ))}
        </div>
      </section>

      {/* featured */}
      <section className="section wrap pt-0">
        <div className="flex items-end justify-between gap-4"><h2 className="text-3xl sm:text-4xl">{t("featured")}</h2><Link href="/explore" className="text-sm font-semibold text-brand-700 hover:underline">{t("see_all")} →</Link></div>
        {featured.length === 0 ? <p className="mt-8 rounded-2xl border border-dashed border-sand-300 p-10 text-center text-ink-soft">{t("no_products")}</p> : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => <ProductCard key={p.id} p={p} catLabel={t(`cat_${p.category}` as keyof Messages)} left={t("p_left")} />)}
          </div>
        )}
      </section>

      {/* faq */}
      <section className="section wrap max-w-3xl pt-0">
        <h2 className="text-3xl sm:text-4xl">{t("faq_title")}</h2>
        <div className="mt-8 divide-y divide-sand-200 rounded-2xl border border-sand-200 bg-white">
          {faqs.map((n) => (
            <details key={n} className="group p-5">
              <summary className="cursor-pointer list-none font-semibold text-brand-900 marker:hidden">{t(`faq${n}_q` as keyof Messages)}</summary>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">{t(`faq${n}_a` as keyof Messages)}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="wrap pb-4">
        <div className="rounded-3xl bg-gradient-to-br from-brand-800 to-brand-900 px-8 py-14 text-center">
          <h2 className="text-3xl text-white sm:text-4xl">{t("cta_title")}</h2>
          <p className="mt-3 text-brand-200">{t("cta_sub")}</p>
          <Link href="/auth/signup" className="btn-accent btn-lg mt-7">{t("nav_signup")}</Link>
        </div>
      </section>
    </>
  );
}
