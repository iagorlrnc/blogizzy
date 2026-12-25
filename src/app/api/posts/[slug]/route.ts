import { NextResponse } from "next/server";
import { ApiError, handler } from "@/lib/api";
import { getPostBySlug } from "@/lib/db/public";

export const GET = handler(async (_request: Request, ctx: RouteContext<"/api/posts/[slug]">) => {
  const { slug } = await ctx.params;
  const result = await getPostBySlug(slug);
  if (!result) throw new ApiError(404, "not_found", "Publicação não encontrada.");
  return NextResponse.json(result);
});
