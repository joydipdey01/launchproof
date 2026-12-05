export const SITE_NAME = "LaunchProof";
export const OWNER = "Joydip Dey";
export const TEAM = "NexaForge";
export const CATEGORIES = ["food", "beverages", "skincare", "fashion", "home", "gadgets", "other"] as const;
export const STATUS_FLOW = ["placed", "packing", "processing", "out_for_delivery", "delivered"] as const;
export const MAX_IMAGES = 4;

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}
