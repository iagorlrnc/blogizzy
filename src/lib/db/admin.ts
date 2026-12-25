import { and, count, desc, eq, inArray, like, ne, or } from "drizzle-orm";
import { ApiError } from "@/lib/api";
import { plainText, renderContent, truncateWords } from "@/lib/content/render";
import { slugify } from "@/lib/slug";
import type { PostInput } from "@/lib/validation";
import type { Database } from "./client";
import { categories, posts, postTags, tags, type Post, type PostStatus } from "./schema";

export interface AdminPost extends Post {
  categoryName: string | null;
  tagNames: string[];
}

async function uniqueSlug(db: Database, base: string, exceptId?: string) {
  const root = slugify(base) || "post";
  for (let i = 1; i < 100; i++) {
    const candidate = i === 1 ? root : `${root}-${i}`;
    const clash = await db
      .select({ id: posts.id })
      .from(posts)
      .where(exceptId ? and(eq(posts.slug, candidate), ne(posts.id, exceptId)) : eq(posts.slug, candidate))
      .get();
    if (!clash) return candidate;
  }
  return `${root}-${crypto.randomUUID().slice(0, 6)}`;
}

async function upsertCategory(db: Database, name: string | null) {
  if (!name) return null;
  const slug = slugify(name);
  if (!slug) return null;
  await db.insert(categories).values({ id: crypto.randomUUID(), name, slug }).onConflictDoNothing();
  const row = await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, slug)).get();
  return row?.id ?? null;
}

async function setPostTags(db: Database, postId: string, names: string[]) {
  await db.delete(postTags).where(eq(postTags.postId, postId));
  const unique = new Map<string, string>();
  for (const name of names) {
    const slug = slugify(name);
    if (slug && !unique.has(slug)) unique.set(slug, name);
  }
  if (unique.size === 0) return;
  await db
    .insert(tags)
    .values([...unique].map(([slug, name]) => ({ id: crypto.randomUUID(), name, slug })))
    .onConflictDoNothing();
  const rows = await db.select({ id: tags.id }).from(tags).where(inArray(tags.slug, [...unique.keys()])).all();
  await db.insert(postTags).values(rows.map((r) => ({ postId, tagId: r.id }))).onConflictDoNothing();
}

/** Define published_at/scheduled_at de acordo com o status escolhido. */
function resolveDates(input: PostInput, existing?: Post) {
  const now = new Date();
  if (input.status === "scheduled") {
    return { publishedAt: input.scheduledAt!, scheduledAt: input.scheduledAt! };
  }
  if (input.status === "published") {
    return {
      // Só preserva a data se o post já estava publicado; vindo de rascunho
      // ou agendamento, publica agora.
      publishedAt: input.publishedAt ?? (existing?.status === "published" ? existing.publishedAt : null) ?? now,
      scheduledAt: null,
    };
  }
  return { publishedAt: existing?.publishedAt ?? null, scheduledAt: null };
}

function contentFields(input: PostInput) {
  const contentHtml = renderContent(input.content);
  const excerpt = input.excerpt || truncateWords(plainText(input.content), 180);
  return { contentJson: JSON.stringify(input.content), contentHtml, excerpt };
}

export async function getAdminPost(db: Database, id: string): Promise<AdminPost | null> {
  const row = await db
    .select({ post: posts, categoryName: categories.name })
    .from(posts)
    .leftJoin(categories, eq(posts.categoryId, categories.id))
    .where(eq(posts.id, id))
    .get();
  if (!row) return null;
  const tagRows = await db
    .select({ name: tags.name })
    .from(postTags)
    .innerJoin(tags, eq(postTags.tagId, tags.id))
    .where(eq(postTags.postId, id))
    .all();
  return { ...row.post, categoryName: row.categoryName, tagNames: tagRows.map((t) => t.name) };
}

export async function listAdminPosts(db: Database, filter: { status?: PostStatus; q?: string } = {}) {
  const conditions = [];
  if (filter.status) conditions.push(eq(posts.status, filter.status));
  if (filter.q) {
    const term = `%${filter.q.replace(/[%_]/g, "")}%`;
    conditions.push(or(like(posts.title, term), like(posts.slug, term)));
  }
  return db
    .select({
      id: posts.id,
      title: posts.title,
      slug: posts.slug,
      status: posts.status,
      publishedAt: posts.publishedAt,
      scheduledAt: posts.scheduledAt,
      updatedAt: posts.updatedAt,
      categoryName: categories.name,
    })
    .from(posts)
    .leftJoin(categories, eq(posts.categoryId, categories.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(posts.updatedAt))
    .limit(200)
    .all();
}

export async function createPost(db: Database, input: PostInput) {
  const id = crypto.randomUUID();
  const slug = await uniqueSlug(db, input.slug || input.title);
  const now = new Date();
  await db.insert(posts).values({
    id,
    title: input.title,
    slug,
    ...contentFields(input),
    coverUrl: input.coverUrl,
    status: input.status,
    categoryId: await upsertCategory(db, input.category),
    ...resolveDates(input),
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
    createdAt: now,
    updatedAt: now,
  });
  await setPostTags(db, id, input.tags);
  return (await getAdminPost(db, id))!;
}

export async function updatePost(db: Database, id: string, input: PostInput) {
  const existing = await db.select().from(posts).where(eq(posts.id, id)).get();
  if (!existing) throw new ApiError(404, "not_found", "Publicação não encontrada.");
  const slug = await uniqueSlug(db, input.slug || existing.slug || input.title, id);
  await db
    .update(posts)
    .set({
      title: input.title,
      slug,
      ...contentFields(input),
      coverUrl: input.coverUrl,
      status: input.status,
      categoryId: await upsertCategory(db, input.category),
      ...resolveDates(input, existing),
      seoTitle: input.seoTitle,
      seoDescription: input.seoDescription,
      updatedAt: new Date(),
    })
    .where(eq(posts.id, id));
  await setPostTags(db, id, input.tags);
  return { post: (await getAdminPost(db, id))!, previousSlug: existing.slug };
}

export async function deletePost(db: Database, id: string) {
  const existing = await db.select({ slug: posts.slug }).from(posts).where(eq(posts.id, id)).get();
  if (!existing) throw new ApiError(404, "not_found", "Publicação não encontrada.");
  await db.delete(posts).where(eq(posts.id, id));
  return existing;
}

export async function duplicatePost(db: Database, id: string) {
  const source = await getAdminPost(db, id);
  if (!source) throw new ApiError(404, "not_found", "Publicação não encontrada.");
  return createPost(db, {
    title: `${source.title} (cópia)`,
    slug: "",
    excerpt: source.excerpt,
    content: JSON.parse(source.contentJson),
    coverUrl: source.coverUrl,
    status: "draft",
    scheduledAt: null,
    publishedAt: null,
    category: source.categoryName,
    tags: source.tagNames,
    seoTitle: source.seoTitle,
    seoDescription: source.seoDescription,
  });
}

export async function getDashboardStats(db: Database) {
  const rows = await db.select({ status: posts.status, n: count() }).from(posts).groupBy(posts.status).all();
  const by = Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<Record<PostStatus, number>>;
  const recent = await db
    .select({ id: posts.id, title: posts.title, status: posts.status, updatedAt: posts.updatedAt })
    .from(posts)
    .orderBy(desc(posts.updatedAt))
    .limit(6)
    .all();
  return {
    total: rows.reduce((acc, r) => acc + r.n, 0),
    drafts: by.draft ?? 0,
    published: by.published ?? 0,
    scheduled: by.scheduled ?? 0,
    recent,
  };
}

export async function listCategoryNames(db: Database) {
  const rows = await db.select({ name: categories.name }).from(categories).orderBy(categories.name).all();
  return rows.map((r) => r.name);
}

export async function listTagNames(db: Database) {
  const rows = await db.select({ name: tags.name }).from(tags).orderBy(tags.name).all();
  return rows.map((r) => r.name);
}
