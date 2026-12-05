import { NextResponse } from "next/server";
import { z } from "zod";
import { adminDb } from "@/lib/supabase/admin";
import { limited, clientIp } from "@/lib/rate-limit";
import { ADMIN_COOKIE, adminCookieOptions, issueAdminToken, sameOrigin } from "@/lib/admin-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  adminId: z.string().min(1).max(100),
  password: z.string().min(1).max(200),
  key: z.string().min(1).max(200),
});

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Enter admin ID, password and key." }, { status: 400 });
  // brute-force protection: 6 attempts / 15 min per IP (no global cap, so nobody can lock the real admin out)
  const ip = clientIp(req);
  const stopIp = await limited(`admin:${ip}`, 6, 900, "Too many attempts. Try again later.");
  if (stopIp) return stopIp;

  const db = adminDb();
  const { data, error } = await db.rpc("verify_admin", { p_id: p.data.adminId, p_password: p.data.password, p_key: p.data.key });
  if (error) {
    console.error("[admin/login] verify_admin failed:", error.message);
    return NextResponse.json({ error: "Admin setup incomplete. Run supabase/admin.sql in the Supabase SQL Editor (and check SUPABASE_SERVICE_ROLE_KEY)." }, { status: 503 });
  }
  if (data !== true) {
    await db.from("audit_log").insert({ action: "admin_login_failed", note: ip });
    // one generic message: never reveal which of the three values was wrong
    return NextResponse.json({ error: "Invalid admin credentials." }, { status: 401 });
  }
  await db.from("audit_log").insert({ action: "admin_login", note: ip });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, await issueAdminToken(), adminCookieOptions);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
