import { defineConfig } from "drizzle-kit";

// Gera SQL a partir do schema; as migrations são aplicadas no D1 com
// `wrangler d1 migrations apply`.
export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./migrations",
  dialect: "sqlite",
});
