import { getEnv } from "@/lib/db/client";

/** URL pública do blog, sem barra final (wrangler var SITE_URL). */
export function siteUrl(): string {
  try {
    return (getEnv().SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  } catch {
    return "http://localhost:3000";
  }
}
