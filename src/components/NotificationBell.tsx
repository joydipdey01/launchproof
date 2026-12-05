"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function NotificationBell({ userId }: { userId: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const sb = createClient();
    const load = async () => {
      const { count } = await sb.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("read", false);
      setCount(count ?? 0);
    };
    load();
    const ch = sb.channel("notif-" + userId)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, load)
      .subscribe();
    const t = setInterval(load, 60000);
    return () => { clearInterval(t); sb.removeChannel(ch); };
  }, [userId]);
  return (
    <Link href="/dashboard/notifications" className="relative rounded-lg p-2 text-brand-700 hover:bg-brand-100" aria-label="Notifications">
      <Bell className="h-5 w-5" />
      {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">{count > 9 ? "9+" : count}</span>}
    </Link>
  );
}
