"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, Store, PlusCircle, Bell, UserCog } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";

export default function DashNav({ role }: { role: "buyer" | "founder" }) {
  const { t } = useI18n();
  const path = usePathname();
  const items = [
    { href: "/dashboard", label: t("d_overview"), Icon: LayoutDashboard },
    { href: "/dashboard/orders", label: t("d_orders"), Icon: Package },
    ...(role === "founder" ? [{ href: "/dashboard/listings", label: t("d_listings"), Icon: Store }, { href: "/dashboard/listings/new", label: t("d_new"), Icon: PlusCircle }] : []),
    { href: "/dashboard/notifications", label: t("d_notifs"), Icon: Bell },
    { href: "/dashboard/settings", label: t("d_settings"), Icon: UserCog },
  ];
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map(({ href, label, Icon }) => {
        const active = path === href;
        return (
          <Link key={href} href={href} className={`flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium ${active ? "bg-brand-800 text-white" : "text-brand-700 hover:bg-brand-100"}`}>
            <Icon className="h-4 w-4" />{label}
          </Link>
        );
      })}
    </nav>
  );
}
