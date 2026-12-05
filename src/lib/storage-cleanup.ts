import "server-only";
import { adminDb } from "@/lib/supabase/admin";

/** Deletes product photos from Supabase Storage. Accepts the public URLs stored on a listing. Never throws. */
export async function removeProductImages(urls: string[]) {
  try {
    const marker = "/storage/v1/object/public/product-images/";
    const paths = urls.map((u) => { const i = u.indexOf(marker); return i >= 0 ? decodeURIComponent(u.slice(i + marker.length)) : ""; }).filter(Boolean);
    if (paths.length) await adminDb().storage.from("product-images").remove(paths);
  } catch (e) { console.error("[storage] could not remove images:", e instanceof Error ? e.message : e); }
}
