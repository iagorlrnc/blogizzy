import { z } from "zod";
import { isTiptapDoc, safeUrl, type TiptapNode } from "@/lib/content/render";
import { POST_STATUSES } from "@/lib/db/schema";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));

const urlOrNull = z
  .string()
  .trim()
  .max(2048)
  .nullish()
  .transform((v, ctx) => {
    if (!v) return null;
    const safe = safeUrl(v);
    if (!safe) {
      ctx.addIssue({ code: "custom", message: "URL inválida." });
      return z.NEVER;
    }
    return safe;
  });

export const TiptapDocSchema = z
  .custom<TiptapNode>((v) => isTiptapDoc(v), { message: "Conteúdo inválido." })
  .refine((v) => JSON.stringify(v).length <= 1_000_000, "Conteúdo grande demais.");

export const PostInputSchema = z
  .object({
    title: z.string().trim().min(1, "Informe um título.").max(200),
    slug: z
      .string()
      .trim()
      .max(96)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use apenas letras minúsculas, números e hífens.")
      .or(z.literal(""))
      .optional(),
    excerpt: z.string().trim().max(300).default(""),
    content: TiptapDocSchema,
    coverUrl: urlOrNull,
    status: z.enum(POST_STATUSES).default("draft"),
    scheduledAt: z.coerce.date().nullish(),
    publishedAt: z.coerce.date().nullish(),
    category: optionalText(60),
    tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
    seoTitle: optionalText(90),
    seoDescription: optionalText(200),
  })
  .superRefine((v, ctx) => {
    if (v.status === "scheduled" && !v.scheduledAt) {
      ctx.addIssue({ code: "custom", path: ["scheduledAt"], message: "Escolha data e hora do agendamento." });
    }
  });

export type PostInput = z.infer<typeof PostInputSchema>;

export const PostListQuerySchema = z.object({
  status: z.enum(POST_STATUSES).optional(),
  q: z.string().trim().max(100).optional(),
});

export const SettingsSchema = z.object({
  siteTitle: z.string().trim().min(1).max(80),
  siteByline: z.string().trim().max(80),
  siteSubtitle: z.string().trim().max(160),
  authorName: z.string().trim().min(1).max(60),
  aboutText: z.string().trim().max(600),
  aboutPhotoUrl: urlOrNull.transform((v) => v ?? ""),
  socialLinks: z
    .array(z.object({ label: z.string().trim().min(1).max(30), url: urlOrNull.pipe(z.string()) }))
    .max(10),
  aboutPageJson: TiptapDocSchema.nullable(),
});

export const PublicListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  perPage: z.coerce.number().int().min(1).max(50).default(10),
  tag: z.string().max(96).optional(),
  category: z.string().max(96).optional(),
  q: z.string().trim().max(100).optional(),
});

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"] as const;
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
