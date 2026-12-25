import { sql } from "drizzle-orm";
import type { SiteSettings } from "@/lib/settings-defaults";
import type { Database } from "./client";
import { settings } from "./schema";

export async function saveSettings(db: Database, values: SiteSettings) {
  const rows = Object.entries(values).map(([key, value]) => ({ key, value: JSON.stringify(value) }));
  await db
    .insert(settings)
    .values(rows)
    .onConflictDoUpdate({ target: settings.key, set: { value: sql`excluded.value` } });
}
