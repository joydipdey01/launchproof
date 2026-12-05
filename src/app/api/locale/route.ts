import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { locale } = await req.json().catch(() => ({ locale: "en" }));
  const l = ["en", "bn", "hi"].includes(locale) ? locale : "en";
  const res = NextResponse.json({ ok: true });
  res.cookies.set("lp_lang", l, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return res;
}
