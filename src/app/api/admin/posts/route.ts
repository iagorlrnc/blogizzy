import { NextResponse } from "next/server";
import { handler, readJson, requireAdmin } from "@/lib/api";
import { createPost, listAdminPosts } from "@/lib/db/admin";
import { getDb } from "@/lib/db/client";
import { revalidatePosts } from "@/lib/revalidate";
import { PostInputSchema, PostListQuerySchema } from "@/lib/validation";

export const GET = handler(async (request: Request) => {
  await requireAdmin(request);
  const filter = PostListQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  return NextResponse.json({ posts: await listAdminPosts(getDb(), filter) });
});

export const POST = handler(async (request: Request) => {
  await requireAdmin(request);
  const input = await readJson(request, PostInputSchema);
  const post = await createPost(getDb(), input);
  if (post.status !== "draft") revalidatePosts();
  return NextResponse.json({ post }, { status: 201 });
});
