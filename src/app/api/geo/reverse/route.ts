import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { limited } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Turns GPS coordinates into a readable area name (e.g. "Salt Lake, Kolkata") for the listing form. Logged-in users only, rate-limited, server-side. */
export async function GET(req: Request) {
  const s = await getSession();
  if (!s || s.profile.banned) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const stop = await limited(`geo:${s.user.id}`, 30, 600, "Too many location lookups. Please type your area.");
  if (stop) return stop;
  const u = new URL(req.url);
  const lat = Number(u.searchParams.get("lat")), lng = Number(u.searchParams.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return NextResponse.json({ error: "Bad coordinates" }, { status: 400 });
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&addressdetails=1&lat=${lat}&lon=${lng}`, {
      headers: { "User-Agent": "LaunchProof/1.0 (listing location)", "Accept-Language": "en" }, signal: AbortSignal.timeout(6000), cache: "no-store",
    });
    if (!r.ok) throw new Error(String(r.status));
    const a = (await r.json())?.address ?? {};
    const area = a.suburb || a.neighbourhood || a.quarter || a.village || a.hamlet || a.town;
    const city = a.city || a.town || a.county || a.state_district || a.village;
    const parts = [area, city && city !== area ? city : null, a.state].filter(Boolean).slice(0, 3);
    const label = String(parts.join(", ")).slice(0, 150);
    return NextResponse.json({ label: label || null });
  } catch { return NextResponse.json({ label: null }); }
}
