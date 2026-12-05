import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/constants";
export default function sitemap(): MetadataRoute.Sitemap {
  const u = siteUrl();
  return ["", "/explore", "/auth/login", "/auth/signup", "/legal/privacy", "/legal/cookies", "/legal/terms"].map((p) => ({ url: u + p }));
}
