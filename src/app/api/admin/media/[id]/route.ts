import { NextResponse } from "next/server";
import { handler, requireAdmin } from "@/lib/api";
import { getDb, getEnv } from "@/lib/db/client";
import { deleteMedia } from "@/lib/r2/media";

export const DELETE = handler(async (request: Request, ctx: RouteContext<"/api/admin/media/[id]">) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  await deleteMedia(getDb(), getEnv().MEDIA, id);
  return NextResponse.json({ ok: true });
});
