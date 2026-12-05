"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { Locale } from "@/types/db";
import type { Messages } from "./dict";

const Ctx = createContext<{ locale: Locale; m: Messages } | null>(null);

export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Messages; children: ReactNode }) {
  return <Ctx.Provider value={{ locale, m: messages }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const c = useContext(Ctx);
  if (!c) throw new Error("I18nProvider missing");
  return { locale: c.locale, t: (k: keyof Messages) => c.m[k] };
}
