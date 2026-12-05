import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { LEGAL, LEGAL_UPDATED } from "@/lib/legal";

export function generateStaticParams() { return Object.keys(LEGAL).map((doc) => ({ doc })); }
export function generateMetadata({ params }: { params: { doc: string } }): Metadata { return { title: LEGAL[params.doc]?.title }; }

export default function LegalPage({ params }: { params: { doc: string } }) {
  const d = LEGAL[params.doc];
  if (!d) notFound();
  return (
    <article className="wrap max-w-3xl py-14">
      <p className="eyebrow">Legal</p>
      <h1 className="mt-2 text-4xl">{d.title}</h1>
      <p className="mt-2 text-sm text-ink-mute">Last updated: {LEGAL_UPDATED}</p>
      <p className="mt-6 leading-relaxed text-ink-soft">{d.intro}</p>
      <div className="mt-8 space-y-7">
        {d.sections.map(([h, b], i) => (
          <section key={h}><h2 className="font-sans text-xl font-semibold">{i + 1}. {h}</h2><p className="mt-2 leading-relaxed text-ink-soft">{b}</p></section>
        ))}
      </div>
      <p className="mt-12 border-t border-sand-200 pt-6 text-sm text-ink-mute">© 2026 Joydip Dey. All rights reserved.</p>
    </article>
  );
}
