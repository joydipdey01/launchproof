import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { adminDb } from "@/lib/supabase/admin";

const PROD = process.env.NODE_ENV === "production";
/** "__Host-" prefix (production): browser only accepts it as Secure, Path=/, no Domain, so it cannot be planted from a subdomain. */
export const ADMIN_COOKIE = PROD ? "__Host-lp_admin" : "lp_admin";
const TTL_SECONDS = 2 * 60 * 60;

function secret() {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("ADMIN_SESSION_SECRET must be set (32+ characters)");
  return s;
}
const mac = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

/** Changes whenever the admin ID / password / key is changed, so old sessions die immediately. */
async function credentialVersion(): Promise<string> {
  const { data } = await adminDb().from("admin_config").select("updated_at").eq("id", 1).maybeSingle();
  return data?.updated_at ? String(new Date(data.updated_at).getTime()) : "none";
}

export async function issueAdminToken() {
  const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + TTL_SECONDS, v: await credentialVersion() })).toString("base64url");
  return `${payload}.${mac(payload)}`;
}

export async function adminTokenValid(token: string | undefined) {
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = Buffer.from(mac(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
  try {
    const j = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!(j.exp > Date.now() / 1000)) return false;
    return j.v === (await credentialVersion());
  } catch { return false; }
}

export async function isAdmin() {
  try { return await adminTokenValid(cookies().get(ADMIN_COOKIE)?.value); } catch { return false; }
}

export const adminCookieOptions = { httpOnly: true, secure: PROD, sameSite: "strict" as const, path: "/", maxAge: TTL_SECONDS };

/** Blocks cross-site posts: the Origin header (when present) must match this site's own host. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true; // SameSite=Strict on the cookie already blocks cross-site requests
  try { return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host")); } catch { return false; }
}
