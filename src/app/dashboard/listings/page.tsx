import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import ListingRow from "@/components/ListingRow";

export const dynamic = "force-dynamic";
export default async function Listings() {
  const s = await getSession();
  if (!s) return null; // the dashboard layout already handles a missing session (no redirect loop)
  if (s.profile.role !== "founder") redirect("/dashboard");
  const { t } = getT();
  const { data } = await s.supabase.from("products").select("id,name,price,demo_price,qty,ai_status,ai_reason,status,images").eq("founder_id", s.user.id).neq("status", "deleted").order("created_at", { ascending: false });
  return (
    <div>
      <div className="flex items-center justify-between"><h1 className="text-3xl">{t("d_listings")}</h1><Link href="/dashboard/listings/new" className="btn-accent btn-sm">{t("d_new")}</Link></div>
      <div className="mt-6 space-y-4">
        {(data ?? []).length === 0 ? <p className="card p-10 text-center text-ink-soft">{t("d_no_listings")}</p>
          : (data ?? []).map((p) => <ListingRow key={p.id} p={{ id: p.id, name: p.name, price: Number(p.price), demo_price: p.demo_price ? Number(p.demo_price) : null, qty: p.qty, ai_status: p.ai_status, ai_reason: p.ai_reason, status: p.status, image: p.images?.[0] ?? null }} />)}
      </div>
    </div>
  );
}
