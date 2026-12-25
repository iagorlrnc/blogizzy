import type { MetadataRoute } from "next";
import { listAllPosts, listTagsWithCount } from "@/lib/db/public";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [posts, tags] = await Promise.all([listAllPosts(), listTagsWithCount()]);
  const categories = new Map(posts.filter((p) => p.category).map((p) => [p.category!.slug, p.publishedAt]));
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1, lastModified: posts[0] ? new Date(posts[0].publishedAt) : undefined },
    { url: `${base}/arquivo`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${base}/sobre`, changeFrequency: "monthly", priority: 0.5 },
    ...posts.map((p) => ({ url: `${base}/post/${p.slug}`, lastModified: new Date(p.publishedAt), changeFrequency: "monthly" as const, priority: 0.8 })),
    ...tags.map((t) => ({ url: `${base}/tag/${t.slug}`, changeFrequency: "weekly" as const, priority: 0.3 })),
    ...[...categories.keys()].map((slug) => ({ url: `${base}/categoria/${slug}`, changeFrequency: "weekly" as const, priority: 0.4 })),
  ];
}
