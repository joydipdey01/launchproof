import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n";
import DashNav from "@/components/DashNav";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s) {
    // Logged in but no profile could be loaded: explain it instead of sending them back to a login page they already passed.
    const { data: { user } } = await createClient().auth.getUser();
    if (!user) redirect("/auth/login?next=/dashboard");
    const { t } = getT();
    return (
      <div className="wrap section max-w-lg text-center">
        <h1 className="text-3xl">{t("d_setup_t")}</h1>
        <p className="mt-3 text-ink-soft">{t("d_setup_d")}</p>
        <div className="mt-6 flex justify-center gap-3">
          <a href="/dashboard" className="btn-primary">{t("c_retry")}</a>
          <a href="/" className="btn-outline">{t("c_back")}</a>
        </div>
      </div>
    );
  }
  if (s.profile.banned) {
    return (
      <div className="wrap section max-w-lg text-center">
        <h1 className="text-3xl">Account terminated</h1>
        <p className="mt-3 text-ink-soft">Your account has been suspended by the LaunchProof admin. If you think this is a mistake, contact the platform owner.</p>
      </div>
    );
  }
  return (
    <div className="wrap grid gap-6 py-8 lg:grid-cols-[220px_1fr]">
      <aside className="lg:sticky lg:top-24 lg:self-start"><DashNav role={s.profile.role} /></aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
