import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PostArticle } from "@/components/blog/PostArticle";
import { getPostBySlug, getSettings } from "@/lib/db/public";

export async function generateMetadata({ params }: PageProps<"/post/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPostBySlug(slug);
  if (!result) return { title: "Não encontrado" };
  const { post } = result;
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;
  return {
    title,
    description,
    alternates: { canonical: `/post/${post.slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      url: `/post/${post.slug}`,
      publishedTime: new Date(post.publishedAt).toISOString(),
      modifiedTime: new Date(post.updatedAt).toISOString(),
      tags: post.tags.map((t) => t.name),
      ...(post.coverUrl && { images: [{ url: post.coverUrl }] }),
    },
    twitter: { card: post.coverUrl ? "summary_large_image" : "summary", title, description },
  };
}

export default async function PostPage({ params }: PageProps<"/post/[slug]">) {
  const { slug } = await params;
  const [result, settings] = await Promise.all([getPostBySlug(slug), getSettings()]);
  if (!result) notFound();
  const { post, prev, next } = result;

  return (
    <>
      <PostArticle {...post} authorName={settings.authorName} />
      {(prev || next) && (
        <nav aria-label="Navegação entre posts" className="mt-12 grid gap-4 border-t border-dotted border-rose pt-6 sm:grid-cols-2">
          <div>
            {prev && (
              <Link href={`/post/${prev.slug}`} className="group block" rel="prev">
                <span className="retro">← post anterior</span>
                <span className="mt-1 block font-display text-lg text-wine group-hover:text-berry">{prev.title}</span>
              </Link>
            )}
          </div>
          <div className="sm:text-right">
            {next && (
              <Link href={`/post/${next.slug}`} className="group block" rel="next">
                <span className="retro">próximo post →</span>
                <span className="mt-1 block font-display text-lg text-wine group-hover:text-berry">{next.title}</span>
              </Link>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
