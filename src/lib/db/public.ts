import { and, asc, count, desc, eq, gt, inArray, like, lt, lte, or } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { yearMonth } from "@/lib/format";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/settings-defaults";
import { getDb, type Database } from "./client";
import { categories, posts, postTags, settings, tags } from "./schema";

/**
 * Consultas do blog público. Todas passam por unstable_cache com as tags
 * "posts"/"settings": o painel chama revalidateTag ao salvar, e o tempo de
 * 60s garante que posts agendados apareçam sozinhos quando chegar a hora.
 * Datas viram números (ms) porque o cache serializa em JSON.
 */

export const CACHE_TAGS = { posts: "posts", settings: "settings" } as const;
const REVALIDATE = 60;

export interface PublicPostSummary {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  coverUrl: string | null;
  publishedAt: number;
  category: { name: string; slug: string } | null;
}

export interface PublicPost extends PublicPostSummary {
  contentHtml: string;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: number;
  tags: { name: string; slug: string }[];
}

/** Publicados, ou agendados cuja hora já chegou (published_at = hora agendada). */
function visible() {
  return and(
    inArray(posts.status, ["published", "scheduled"]),
    lte(posts.publishedAt, new Date()),
  );
}

const summaryColumns = {
  id: posts.id,
  title: posts.title,
  slug: posts.slug,
  excerpt: posts.excerpt,
  coverUrl: posts.coverUrl,
  publishedAt: posts.publishedAt,
  categoryName: categories.name,
  categorySlug: categories.slug,
};

type SummaryRow = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  coverUrl: string | null;
  publishedAt: Date | null;
  categoryName: string | null;
  categorySlug: string | null;
};

function toSummary(r: SummaryRow): PublicPostSummary {
  return {
    id: r.id,
    title: r.title,
    slug: r.slug,
    excerpt: r.excerpt,
    coverUrl: r.coverUrl,
    publishedAt: r.publishedAt?.getTime() ?? 0,
    category: r.categorySlug ? { name: r.categoryName ?? r.categorySlug, slug: r.categorySlug } : null,
  };
}

export interface ListOptions {
  page?: number;
  perPage?: number;
  tag?: string;
  category?: string;
  q?: string;
}

export const listPosts = unstable_cache(
  async (opts: ListOptions = {}) => {
    const db = getDb();
    const perPage = Math.min(Math.max(opts.perPage ?? 8, 1), 50);
    const page = Math.max(opts.page ?? 1, 1);

    const conditions = [visible()];
    if (opts.category) conditions.push(eq(categories.slug, opts.category));
    if (opts.tag) {
      conditions.push(
        inArray(
          posts.id,
          db
            .select({ id: postTags.postId })
            .from(postTags)
            .innerJoin(tags, eq(postTags.tagId, tags.id))
            .where(eq(tags.slug, opts.tag)),
        ),
      );
    }
    if (opts.q) {
      const term = `%${opts.q.replace(/[%_]/g, "")}%`;
      conditions.push(or(like(posts.title, term), like(posts.excerpt, term), like(posts.contentHtml, term)));
    }
    const where = and(...conditions);

    const [rows, totalRow] = await Promise.all([
      db
        .select(summaryColumns)
        .from(posts)
        .leftJoin(categories, eq(posts.categoryId, categories.id))
        .where(where)
        .orderBy(desc(posts.publishedAt))
        .limit(perPage)
        .offset((page - 1) * perPage)
        .all(),
      db
        .select({ n: count() })
        .from(posts)
        .leftJoin(categories, eq(posts.categoryId, categories.id))
        .where(where)
        .get(),
    ]);
    const total = totalRow?.n ?? 0;
    return { posts: rows.map(toSummary), total, page, perPage, pages: Math.max(1, Math.ceil(total / perPage)) };
  },
  ["public-list-posts"],
  { tags: [CACHE_TAGS.posts], revalidate: REVALIDATE },
);

export const getPostBySlug = unstable_cache(
  async (slug: string): Promise<{ post: PublicPost; prev: PublicPostSummary | null; next: PublicPostSummary | null } | null> => {
    const db = getDb();
    const row = await db
      .select({
        ...summaryColumns,
        contentHtml: posts.contentHtml,
        seoTitle: posts.seoTitle,
        seoDescription: posts.seoDescription,
        updatedAt: posts.updatedAt,
      })
      .from(posts)
      .leftJoin(categories, eq(posts.categoryId, categories.id))
      .where(and(eq(posts.slug, slug), visible()))
      .get();
    if (!row || !row.publishedAt) return null;

    const [postTagRows, prevRow, nextRow] = await Promise.all([
      db
        .select({ name: tags.name, slug: tags.slug })
        .from(postTags)
        .innerJoin(tags, eq(postTags.tagId, tags.id))
        .where(eq(postTags.postId, row.id))
        .orderBy(asc(tags.name))
        .all(),
      db
        .select(summaryColumns)
        .from(posts)
        .leftJoin(categories, eq(posts.categoryId, categories.id))
        .where(and(visible(), lt(posts.publishedAt, row.publishedAt)))
        .orderBy(desc(posts.publishedAt))
        .get(),
      db
        .select(summaryColumns)
        .from(posts)
        .leftJoin(categories, eq(posts.categoryId, categories.id))
        .where(and(visible(), gt(posts.publishedAt, row.publishedAt)))
        .orderBy(asc(posts.publishedAt))
        .get(),
    ]);

    return {
      post: {
        ...toSummary(row),
        contentHtml: row.contentHtml,
        seoTitle: row.seoTitle,
        seoDescription: row.seoDescription,
        updatedAt: row.updatedAt.getTime(),
        tags: postTagRows,
      },
      prev: prevRow ? toSummary(prevRow) : null,
      next: nextRow ? toSummary(nextRow) : null,
    };
  },
  ["public-post-by-slug"],
  { tags: [CACHE_TAGS.posts], revalidate: REVALIDATE },
);

/** Lista enxuta de todos os posts visíveis (arquivo e sitemap). */
export const listAllPosts = unstable_cache(
  async () => {
    const rows = await getDb()
      .select(summaryColumns)
      .from(posts)
      .leftJoin(categories, eq(posts.categoryId, categories.id))
      .where(visible())
      .orderBy(desc(posts.publishedAt))
      .all();
    return rows.map(toSummary);
  },
  ["public-all-posts"],
  { tags: [CACHE_TAGS.posts], revalidate: REVALIDATE },
);

export const listTagsWithCount = unstable_cache(
  async () => {
    return getDb()
      .select({ name: tags.name, slug: tags.slug, count: count(posts.id) })
      .from(tags)
      .innerJoin(postTags, eq(postTags.tagId, tags.id))
      .innerJoin(posts, and(eq(postTags.postId, posts.id), visible()))
      .groupBy(tags.id)
      .orderBy(desc(count(posts.id)), asc(tags.name))
      .all();
  },
  ["public-tags"],
  { tags: [CACHE_TAGS.posts], revalidate: REVALIDATE },
);

export const getTaxonomyName = unstable_cache(
  async (kind: "tag" | "category", slug: string) => {
    const table = kind === "tag" ? tags : categories;
    const row = await getDb().select({ name: table.name }).from(table).where(eq(table.slug, slug)).get();
    return row?.name ?? null;
  },
  ["public-taxonomy-name"],
  { tags: [CACHE_TAGS.posts], revalidate: REVALIDATE },
);

/** Leitura direta (sem cache), usada no painel. */
export async function loadSettings(db: Database): Promise<SiteSettings> {
    const rows = await db.select().from(settings).all();
    const merged: Record<string, unknown> = { ...DEFAULT_SETTINGS };
    for (const row of rows) {
      if (!(row.key in DEFAULT_SETTINGS)) continue;
      try {
        merged[row.key] = JSON.parse(row.value);
      } catch {
        /* valor corrompido: fica o padrão */
      }
    }
    // Sem assinatura salva, segue o nome da autora.
    if (!rows.some((row) => row.key === "siteByline")) merged.siteByline = `por ${merged.authorName}`;
    return merged as unknown as SiteSettings;
}

export const getSettings = unstable_cache(
  async (): Promise<SiteSettings> => loadSettings(getDb()),
  ["public-settings-v2"],
  { tags: [CACHE_TAGS.settings], revalidate: 3600 },
);

/** Agrupa posts por ano → mês (para /arquivo e para a sidebar). */
export function groupByMonth(list: PublicPostSummary[]) {
  const years = new Map<number, Map<number, PublicPostSummary[]>>();
  for (const post of list) {
    const { year: y, month: m } = yearMonth(post.publishedAt);
    if (!years.has(y)) years.set(y, new Map());
    const months = years.get(y)!;
    if (!months.has(m)) months.set(m, []);
    months.get(m)!.push(post);
  }
  return [...years.entries()].map(([year, months]) => ({
    year,
    months: [...months.entries()].map(([month, items]) => ({ month, posts: items })),
  }));
}

