import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { adminDb } from "@/lib/supabase/admin";
import type { Profile } from "@/types/db";

/**
 * Loads the user's profile and never throws.
 * 1) read with the user's own session (RLS applies),
 * 2) if that fails or is empty, create the row from the sign-up details (server key, own id only) and read it with the server key.
 * `user.id` always comes from supabase.auth.getUser() (verified by Supabase), so this can only ever return the caller's own row.
 */
export async function ensureProfile(supabase: SupabaseClient, user: User): Promise<Profile | null> {
  try {
    const own = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
    if (own.data) return own.data as Profile;
    if (own.error) console.error("[auth] profile read (user session) failed:", own.error.message);
  } catch (e) { console.error("[auth] profile read crashed:", e instanceof Error ? e.message : e); }

  try {
    const db = adminDb();
    const m = (user.user_metadata ?? {}) as Record<string, unknown>;
    const ins = await db.from("profiles").upsert(
      { id: user.id, role: m.role === "founder" ? "founder" : "buyer", full_name: String(m.full_name ?? "").slice(0, 100), company: String(m.company ?? "").slice(0, 100) },
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (ins.error) console.error("[auth] could not create missing profile:", ins.error.message);
    const row = await db.from("profiles").select("*").eq("id", user.id).maybeSingle();
    if (row.error) console.error("[auth] profile read (server key) failed:", row.error.message);
    return (row.data as Profile | null) ?? null;
  } catch (e) {
    console.error("[auth] profile fallback failed (check SUPABASE_SERVICE_ROLE_KEY and that schema.sql was run):", e instanceof Error ? e.message : e);
    return null;
  }
}

/** Returns the signed-in user + profile, or null. */
export async function getSession() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const profile = await ensureProfile(supabase, user);
  if (!profile) return null;
  return { supabase, user, profile };
}
