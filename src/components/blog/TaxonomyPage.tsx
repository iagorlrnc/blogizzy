import { notFound } from "next/navigation";
import { listPosts, getTaxonomyName } from "@/lib/db/public";
import { Pagination } from "./Pagination";
import { PostList } from "./PostList";

export async function TaxonomyPage({ kind, slug, page }: { kind: "tag" | "category"; slug: string; page: number }) {
  const name = await getTaxonomyName(kind, slug);
  if (!name) notFound();
  const { posts, pages } = await listPosts({ page, perPage: 12, ...(kind === "tag" ? { tag: slug } : { category: slug }) });

  return (
    <div className="fade-in">
      <header className="mb-8">
        <p className="retro">{kind === "tag" ? "marcador" : "categoria"}</p>
        <h1 className="text-4xl">
          <em>{name}</em>
        </h1>
      </header>
      {posts.length === 0 ? <p className="retro">nenhuma publicação aqui ainda.</p> : <PostList posts={posts} />}
      <Pagination page={page} pages={pages} basePath={`/${kind === "tag" ? "tag" : "categoria"}/${slug}`} />
    </div>
  );
}

export function pageFrom(raw: string | string[] | undefined) {
  return Math.max(1, Math.min(10_000, Number.parseInt(typeof raw === "string" ? raw : "1", 10) || 1));
}
