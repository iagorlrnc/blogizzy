import type { Metadata } from "next";
import Link from "next/link";
import { groupByMonth, listAllPosts } from "@/lib/db/public";
import { formatShortDate, MONTHS } from "@/lib/format";

export const metadata: Metadata = { title: "Arquivo", alternates: { canonical: "/arquivo" } };

export default async function ArchivePage() {
  const archive = groupByMonth(await listAllPosts());

  return (
    <div className="fade-in">
      <h1 className="mb-8 text-4xl">
        <em>Arquivo</em>
      </h1>
      {archive.length === 0 && <p className="retro">nada arquivado ainda.</p>}
      <div className="space-y-10">
        {archive.map((y) => (
          <section key={y.year} aria-labelledby={`ano-${y.year}`}>
            <h2 id={`ano-${y.year}`} className="mb-4 border-b border-dotted border-rose pb-1 text-2xl">
              {y.year}
            </h2>
            <div className="space-y-6">
              {y.months.map((m) => (
                <section key={m.month} id={`${y.year}-${m.month + 1}`} className="scroll-mt-6">
                  <h3 className="retro mb-2 !text-sm">{MONTHS[m.month]}</h3>
                  <ul className="space-y-1.5">
                    {m.posts.map((p) => (
                      <li key={p.id} className="flex gap-3">
                        <span className="retro w-20 shrink-0 pt-0.5">{formatShortDate(p.publishedAt).slice(0, 5)}</span>
                        <Link href={`/post/${p.slug}`} className="link">
                          {p.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
