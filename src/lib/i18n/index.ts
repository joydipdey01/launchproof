import "server-only";
import { cookies } from "next/headers";
import type { Locale } from "@/types/db";
import { DICT, type Messages } from "./dict";

export function getLocale(): Locale {
  const c = cookies().get("lp_lang")?.value;
  return c === "bn" || c === "hi" ? c : "en";
}

export function getT() {
  const locale = getLocale();
  const m: Messages = DICT[locale];
  return { locale, t: (k: keyof Messages) => m[k] };
}
