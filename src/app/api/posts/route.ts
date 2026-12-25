import { NextResponse } from "next/server";
import { handler } from "@/lib/api";
import { listPosts } from "@/lib/db/public";
import { PublicListQuerySchema } from "@/lib/validation";

export const GET = handler(async (request: Request) => {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const query = PublicListQuerySchema.parse(params);
  return NextResponse.json(await listPosts(query));
});
