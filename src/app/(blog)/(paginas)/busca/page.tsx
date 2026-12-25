import type { Metadata } from "next";
import { Pagination } from "@/components/blog/Pagination";
import { PostList } from "@/components/blog/PostList";
import { pageFrom } from "@/components/blog/TaxonomyPage";
import { listPosts } from "@/lib/db/public";

export const metadata: Metadata = { title: "Busca", robots: { index: false } };

export default async function SearchPage({ searchParams }: PageProps<"/busca">) {
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 100);
  const page = pageFrom(sp.page);
  const result = q.length >= 2 ? await listPosts({ q, page, perPage: 12 }) : null;

  return (
    <div className="fade-in">
      <h1 className="mb-6 text-4xl">
        <em>Busca</em>
      </h1>
      <form role="search" action="/busca" className="mb-10 flex gap-2">
        <label htmlFor="q" className="sr-only">
          Buscar no blog
        </label>
        <input id="q" name="q" type="search" defaultValue={q} placeholder="o que você procura?" className="field" minLength={2} />
        <button type="submit" className="btn">
          buscar
        </button>
      </form>
      {result && (
        <>
          <p role="status" className="retro mb-6">
            {result.total === 0
              ? `nada encontrado para “${q}”.`
              : `${result.total} ${result.total === 1 ? "publicação encontrada" : "publicações encontradas"} para “${q}”`}
          </p>
          <PostList posts={result.posts} />
          <Pagination page={page} pages={result.pages} basePath="/busca" query={{ q }} />
        </>
      )}
    </div>
  );
}
