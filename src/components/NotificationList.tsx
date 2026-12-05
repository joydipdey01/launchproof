"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/provider";
import { dateTime } from "@/lib/format";
import type { Notification } from "@/types/db";

export default function NotificationList({ items, userId }: { items: Notification[]; userId: string }) {
  const { t } = useI18n();
  const router = useRouter();
  async function markAll() { await createClient().from("notifications").update({ read: true }).eq("user_id", userId).eq("read", false); router.refresh(); }
  return (
    <div>
      <div className="flex items-center justify-between"><h1 className="text-3xl">{t("d_notifs")}</h1>{items.some((n) => !n.read) && <button onClick={markAll} className="btn-outline btn-sm">{t("d_mark_read")}</button>}</div>
      <div className="mt-6 space-y-3">
        {items.length === 0 ? <p className="card p-10 text-center text-ink-soft">{t("d_no_notifs")}</p> : items.map((n) => {
          const inner = (
            <div className={`card flex gap-3 p-4 ${n.read ? "" : "border-accent-300 bg-accent-50"}`}>
              <Bell className={`mt-0.5 h-5 w-5 shrink-0 ${n.read ? "text-brand-300" : "text-accent-600"}`} />
              <div><p className="text-sm text-brand-900">{n.message}</p><p className="mt-1 text-xs text-ink-mute">{dateTime(n.created_at)}</p></div>
            </div>
          );
          return n.link ? <Link key={n.id} href={n.link}>{inner}</Link> : <div key={n.id}>{inner}</div>;
        })}
      </div>
    </div>
  );
}
