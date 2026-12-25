import { NextResponse } from "next/server";
import { handler, requireAdmin } from "@/lib/api";
import { duplicatePost } from "@/lib/db/admin";
import { getDb } from "@/lib/db/client";

export const POST = handler(async (request: Request, ctx: RouteContext<"/api/admin/posts/[id]/duplicate">) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  return NextResponse.json({ post: await duplicatePost(getDb(), id) }, { status: 201 });
});
