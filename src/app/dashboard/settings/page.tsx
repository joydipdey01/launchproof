import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import SettingsForm from "@/components/SettingsForm";

export const dynamic = "force-dynamic";
export default async function Page() {
  const s = await getSession();
  if (!s) return null; // the dashboard layout already handles a missing session (no redirect loop)
  const { t } = getT();
  const p = s.profile;
  return <div><h1 className="mb-6 text-3xl">{t("d_settings")}</h1>
    <SettingsForm userId={s.user.id} isFounder={p.role === "founder"} initial={{ full_name: p.full_name, company: p.company, phone: p.phone, address: p.address }} /></div>;
}
