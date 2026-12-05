import Link from "next/link";
import { Star, MapPin, ImageOff } from "lucide-react";
import { inr } from "@/lib/format";

export interface CardProduct {
  id: string; name: string; category: string; price: number; demo_price: number | null; qty: number;
  images: string[]; location_text: string; avg?: number; count?: number; company?: string;
}

export default function ProductCard({ p, catLabel, left }: { p: CardProduct; catLabel: string; left: string }) {
  const hasDemo = p.demo_price && p.demo_price < p.price;
  return (
    <Link href={`/product/${p.id}`} className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lift">
      <div className="relative aspect-[4/3] bg-sand-100">
        {p.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.images[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-[1.03]" />
        ) : <div className="grid h-full place-items-center text-brand-300"><ImageOff className="h-8 w-8" /></div>}
        <span className="badge-info absolute left-3 top-3 bg-white/95">{catLabel}</span>
        {hasDemo && <span className="badge-warn absolute right-3 top-3">-{Math.round(100 - (Number(p.demo_price) / p.price) * 100)}%</span>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 font-sans text-base font-semibold text-brand-900">{p.name}</h3>
        {p.company && <p className="mt-0.5 line-clamp-1 text-xs text-ink-mute">{p.company}</p>}
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-lg font-bold text-brand-900">{inr(hasDemo ? p.demo_price : p.price)}</span>
          {hasDemo && <span className="text-sm text-ink-mute line-through">{inr(p.price)}</span>}
        </div>
        <div className="mt-auto flex items-center justify-between pt-3 text-xs text-ink-soft">
          <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{p.location_text || "-"}</span>
          <span className="inline-flex items-center gap-1">
            {p.count ? <><Star className="h-3.5 w-3.5 fill-accent-400 text-accent-400" />{p.avg?.toFixed(1)} ({p.count})</> : <span>{p.qty} {left}</span>}
          </span>
        </div>
      </div>
    </Link>
  );
}
