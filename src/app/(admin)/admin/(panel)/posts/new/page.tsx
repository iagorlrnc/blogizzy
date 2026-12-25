import { EMPTY_POST } from "@/components/admin/editor-types";
import { PostEditor } from "@/components/admin/PostEditor";
import { listCategoryNames, listTagNames } from "@/lib/db/admin";
import { getDb } from "@/lib/db/client";
import { loadSettings } from "@/lib/db/public";

export const metadata = { title: "Nova publicação" };

export default async function NewPostPage() {
  const db = getDb();
  const [categories, tags, settings] = await Promise.all([listCategoryNames(db), listTagNames(db), loadSettings(db)]);
  return (
    <>
      <h1 className="mb-6 text-3xl">Nova publicação</h1>
      <PostEditor initial={EMPTY_POST} categories={categories} tagSuggestions={tags} authorName={settings.authorName} />
    </>
  );
}
