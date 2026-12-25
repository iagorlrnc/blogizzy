import { desc, eq } from "drizzle-orm";
import { ApiError } from "@/lib/api";
import type { Database } from "@/lib/db/client";
import { media, type Media } from "@/lib/db/schema";
import { slugify } from "@/lib/slug";
import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/lib/validation";

// Metadados no D1, bytes no R2. As imagens são servidas pela rota
// /media/<key>, que lê do bucket com cache longo (as chaves são imutáveis).

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export function mediaUrl(key: string) {
  return `/media/${key}`;
}

export function listMedia(db: Database): Promise<Media[]> {
  return db.select().from(media).orderBy(desc(media.createdAt)).all();
}

export async function uploadMedia(db: Database, bucket: R2Bucket, file: File): Promise<Media> {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    throw new ApiError(415, "unsupported_type", "Envie uma imagem JPG, PNG, WebP, GIF ou AVIF.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError(413, "too_large", "A imagem deve ter no máximo 8 MB.");
  }
  const id = crypto.randomUUID();
  const now = new Date();
  const stem = slugify(file.name.replace(/\.[^.]+$/, "")) || "imagem";
  const key = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${id.slice(0, 8)}-${stem}.${EXT[file.type]}`;

  await bucket.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type, cacheControl: "public, max-age=31536000, immutable" },
  });
  const row = { id, key, url: mediaUrl(key), filename: file.name.slice(0, 200), mime: file.type, size: file.size, createdAt: now };
  await db.insert(media).values(row);
  return row;
}

export async function deleteMedia(db: Database, bucket: R2Bucket, id: string) {
  const row = await db.select().from(media).where(eq(media.id, id)).get();
  if (!row) throw new ApiError(404, "not_found", "Imagem não encontrada.");
  await bucket.delete(row.key);
  await db.delete(media).where(eq(media.id, id));
}
