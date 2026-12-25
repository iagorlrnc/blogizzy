import { notFound } from "next/navigation";
import { PostEditor } from "@/components/admin/PostEditor";
import { EMPTY_POST, type EditorPost } from "@/components/admin/editor-types";
import { isTiptapDoc } from "@/lib/content/render";
import { getAdminPost, listCategoryNames, listTagNames } from "@/lib/db/admin";
import { getDb } from "@/lib/db/client";
import { loadSettings } from "@/lib/db/public";

export const metadata = { title: "Editar publicação" };

export default async function EditPostPage({ params }: PageProps<"/admin/posts/[id]">) {
  const { id } = await params;
  const db = getDb();
  const [post, categories, tags, settings] = await Promise.all([
    getAdminPost(db, id),
    listCategoryNames(db),
    listTagNames(db),
    loadSettings(db),
  ]);
  if (!post) notFound();

  let content = EMPTY_POST.content;
  try {
    const parsed: unknown = JSON.parse(post.contentJson);
    if (isTiptapDoc(parsed)) content = parsed;
  } catch {
    /* conteúdo inválido: começa vazio */
  }

  const initial: EditorPost = {
    id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    content,
    coverUrl: post.coverUrl,
    status: post.status,
    scheduledAt: post.scheduledAt?.getTime() ?? null,
    publishedAt: post.publishedAt?.getTime() ?? null,
    category: post.categoryName ?? "",
    tags: post.tagNames,
    seoTitle: post.seoTitle ?? "",
    seoDescription: post.seoDescription ?? "",
  };

  return (
    <>
      <h1 className="mb-6 text-3xl">Editar publicação</h1>
      <PostEditor key={post.id} initial={initial} categories={categories} tagSuggestions={tags} authorName={settings.authorName} />
    </>
  );
}
