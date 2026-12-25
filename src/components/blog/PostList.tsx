import Link from "next/link";
import type { PublicPostSummary } from "@/lib/db/public";
import { formatLongDate } from "@/lib/format";

/** Lista simples: título, data e uma linha de resumo. */
export function PostList({ posts }: { posts: PublicPostSummary[] }) {
  return (
    <ul className="divide-y divide-dotted divide-rose">
      {posts.map((p) => (
        <li key={p.id} className="py-5 first:pt-0">
          <p className="retro">
            <time dateTime={new Date(p.publishedAt).toISOString()}>{formatLongDate(p.publishedAt)}</time>
          </p>
          <h3 className="mt-1 text-xl md:text-2xl">
            <Link href={`/post/${p.slug}`} className="transition-colors hover:text-berry">
              {p.title}
            </Link>
          </h3>
          {p.excerpt && <p className="mt-1 line-clamp-1 text-[0.9375rem] text-muted">{p.excerpt}</p>}
        </li>
      ))}
    </ul>
  );
}
