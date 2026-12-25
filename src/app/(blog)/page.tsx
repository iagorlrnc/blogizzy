import { HomeSections, POSTS_PER_HOME_PAGE } from "@/components/blog/HomeSections";
import { Pagination } from "@/components/blog/Pagination";
import { listPosts } from "@/lib/db/public";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const raw = (await searchParams).page;
  const page = Math.max(1, Math.min(10_000, Number.parseInt(typeof raw === "string" ? raw : "1", 10) || 1));
  const { posts, pages } = await listPosts({ page, perPage: POSTS_PER_HOME_PAGE });

  if (posts.length === 0) {
    return <p className="retro bg-cream py-24 text-center">nenhuma publicação por aqui ainda ✿</p>;
  }

  return (
    <>
      <h2 className="sr-only">Publicações</h2>
      <HomeSections posts={posts} page={page} />
      {pages > 1 && (
        <div className="w-full bg-cream pb-16">
          <Pagination page={page} pages={pages} basePath="/" />
        </div>
      )}
    </>
  );
}
