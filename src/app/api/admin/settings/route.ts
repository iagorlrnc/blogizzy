import { NextResponse } from "next/server";
import { handler, readJson, requireAdmin } from "@/lib/api";
import { getDb } from "@/lib/db/client";
import { loadSettings } from "@/lib/db/public";
import { saveSettings } from "@/lib/db/settings";
import { revalidateSettings } from "@/lib/revalidate";
import { SettingsSchema } from "@/lib/validation";

export const GET = handler(async (request: Request) => {
  await requireAdmin(request);
  return NextResponse.json({ settings: await loadSettings(getDb()) });
});

export const PUT = handler(async (request: Request) => {
  await requireAdmin(request);
  const input = await readJson(request, SettingsSchema);
  await saveSettings(getDb(), input);
  revalidateSettings();
  return NextResponse.json({ settings: input });
});
