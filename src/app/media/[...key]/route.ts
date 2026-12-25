import { getEnv } from "@/lib/db/client";

// Serve as imagens do R2. As chaves nunca são reaproveitadas, então o cache
// pode ser imutável; ETag permite 304 em revalidações do navegador.
export async function GET(request: Request, ctx: RouteContext<"/media/[...key]">) {
  const { key } = await ctx.params;
  const objectKey = key.map(decodeURIComponent).join("/");
  if (objectKey.includes("..")) return new Response("Not found", { status: 404 });

  const object = await getEnv().MEDIA.get(objectKey, {
    onlyIf: { etagDoesNotMatch: request.headers.get("if-none-match")?.replace(/"/g, "") ?? "" },
  });
  if (!object) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "public, max-age=31536000, immutable");
  headers.set("x-content-type-options", "nosniff");
  if (!("body" in object)) return new Response(null, { status: 304, headers });
  return new Response(object.body, { headers });
}
