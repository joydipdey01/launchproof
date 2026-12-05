/** Browser geolocation with clear error codes. Client-side only. */
export type GeoErrorCode = "denied" | "unavailable" | "timeout" | "insecure" | "unsupported";
export interface GeoPoint { lat: number; lng: number; accuracy: number }

function once(opts: PositionOptions): Promise<GeoPoint> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      (e) => reject(e.code === 1 ? "denied" : e.code === 3 ? "timeout" : "unavailable"),
      opts,
    );
  });
}

/** Tries precise GPS first, then falls back to network location (Wi-Fi / mobile) so it also works on laptops. */
export async function getPosition(): Promise<GeoPoint> {
  if (typeof window === "undefined" || !("geolocation" in navigator)) throw "unsupported" as GeoErrorCode;
  if (!window.isSecureContext) throw "insecure" as GeoErrorCode; // geolocation only works on https:// or http://localhost
  try {
    return await once({ enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
  } catch (first) {
    if (first === "denied") throw first as GeoErrorCode;
    return once({ enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }).catch((e) => { throw e as GeoErrorCode; });
  }
}
