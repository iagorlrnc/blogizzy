import { NextResponse } from "next/server";
import { ApiError, handler, requireAdmin } from "@/lib/api";
import { getDb, getEnv } from "@/lib/db/client";
import { listMedia, uploadMedia } from "@/lib/r2/media";

export const GET = handler(async (request: Request) => {
  await requireAdmin(request);
  return NextResponse.json({ media: await listMedia(getDb()) });
});

export const POST = handler(async (request: Request) => {
  await requireAdmin(request);
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "missing_file", "Envie um arquivo no campo \"file\".");
  const media = await uploadMedia(getDb(), getEnv().MEDIA, file);
  return NextResponse.json({ media }, { status: 201 });
});
