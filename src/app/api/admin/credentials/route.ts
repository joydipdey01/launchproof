import { NextResponse } from "next/server";
import { z } from "zod";
import { adminDb } from "@/lib/supabase/admin";
import { limited, clientIp } from "@/lib/rate-limit";
import { ADMIN_COOKIE, adminCookieOptions, isAdmin, sameOrigin } from "@/lib/admin-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  currentPassword: z.string().min(1).max(200),
  newId: z.string().trim().min(4).max(100).optional(),
  newPassword: z.string().min(12).max(200).optional(),
  newKey: z.string().min(6).max(200).optional(),
}).refine((v) => v.newId || v.newPassword || v.newKey, { message: "Enter at least one new value." });

/** Change admin ID / password / key. Needs a valid admin session AND the current password. */
export async function POST(req: Request) {
  if (!sameOrigin(req) || !(await isAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const stop = await limited(`admin-cred:${clientIp(req)}`, 5, 900, "Too many attempts. Try again later.");
  if (stop) return stop;

  const db = adminDb();
  const { data, error } = await db.rpc("update_admin_credentials", {
    p_current_password: p.data.currentPassword,
    p_new_id: p.data.newId ?? null, p_new_password: p.data.newPassword ?? null, p_new_key: p.data.newKey ?? null,
  });
  if (error) return NextResponse.json({ error: "Could not update credentials." }, { status: 500 });
  if (data !== true) return NextResponse.json({ error: "Current password is wrong." }, { status: 401 });
  await db.from("audit_log").insert({ action: "change_credentials" });

  // sign this session out so the new login is used straight away
  const res = NextResponse.json({ ok: true, message: "Credentials changed. Please log in again." });
  res.cookies.set(ADMIN_COOKIE, "", { ...adminCookieOptions, maxAge: 0 });
  return res;
}
