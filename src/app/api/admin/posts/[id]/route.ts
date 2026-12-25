import { NextResponse } from "next/server";
import { ApiError, handler, readJson, requireAdmin } from "@/lib/api";
import { deletePost, getAdminPost, updatePost } from "@/lib/db/admin";
import { getDb } from "@/lib/db/client";
import { revalidatePosts } from "@/lib/revalidate";
import { PostInputSchema } from "@/lib/validation";

type Ctx = RouteContext<"/api/admin/posts/[id]">;

export const GET = handler(async (request: Request, ctx: Ctx) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  const post = await getAdminPost(getDb(), id);
  if (!post) throw new ApiError(404, "not_found", "Publicação não encontrada.");
  return NextResponse.json({ post });
});

export const PUT = handler(async (request: Request, ctx: Ctx) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  const input = await readJson(request, PostInputSchema);
  const { post } = await updatePost(getDb(), id, input);
  revalidatePosts();
  return NextResponse.json({ post });
});

export const DELETE = handler(async (request: Request, ctx: Ctx) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  await deletePost(getDb(), id);
  revalidatePosts();
  return NextResponse.json({ ok: true });
});
