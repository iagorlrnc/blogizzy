import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

export type Database = ReturnType<typeof createDb>;

export function createDb(d1: D1Database) {
  return drizzle(d1, { schema });
}

/** Bindings da Cloudflare (D1, R2, KV, vars) no request atual. */
export function getEnv(): CloudflareEnv {
  return getCloudflareContext().env;
}

export function getDb(): Database {
  return createDb(getEnv().DB);
}
