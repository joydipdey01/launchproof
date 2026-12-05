import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import ListingForm from "@/components/ListingForm";

export const dynamic = "force-dynamic";
export default async function NewListing() {
  const s = await getSession();
  if (!s) return null; // the dashboard layout already handles a missing session (no redirect loop)
  if (s.profile.role !== "founder") redirect("/dashboard");
  const { t } = getT();
  return <div><h1 className="mb-6 text-3xl">{t("l_title")}</h1><ListingForm userId={s.user.id} /></div>;
}
