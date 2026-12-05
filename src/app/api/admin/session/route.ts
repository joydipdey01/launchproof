import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-session";

export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({ ok: await isAdmin() }, { headers: { "Cache-Control": "no-store" } });
}
