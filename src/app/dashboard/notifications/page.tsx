import { getSession } from "@/lib/auth";
import NotificationList from "@/components/NotificationList";

export const dynamic = "force-dynamic";
export default async function Page() {
  const s = await getSession();
  if (!s) return null; // the dashboard layout already handles a missing session (no redirect loop)
  const { data } = await s.supabase.from("notifications").select("*").eq("user_id", s.user.id).order("created_at", { ascending: false }).limit(100);
  return <NotificationList items={data ?? []} userId={s.user.id} />;
}
