import Link from "next/link";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { getDashboardStats } from "@/lib/db/admin";
import { getDb } from "@/lib/db/client";
import { formatShortDate, formatTime } from "@/lib/format";

export default async function DashboardPage() {
  const stats = await getDashboardStats(getDb());
  const cards = [
    { label: "publicações", value: stats.total, href: "/admin/posts" },
    { label: "publicadas", value: stats.published, href: "/admin/posts?status=published" },
    { label: "rascunhos", value: stats.drafts, href: "/admin/posts?status=draft" },
    { label: "agendadas", value: stats.scheduled, href: "/admin/posts?status=scheduled" },
  ];

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl">
          Olá <em>de novo</em> ♡
        </h1>
        <Link href="/admin/posts/new" className="btn">
          + nova publicação
        </Link>
      </div>

      <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map((c) => (
          <li key={c.label}>
            <Link href={c.href} className="block rounded-sm border border-line bg-cream p-5 transition-colors hover:border-berry">
              <span className="block font-display text-4xl text-wine">{c.value}</span>
              <span className="retro">{c.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section aria-labelledby="recent-title">
        <h2 id="recent-title" className="mb-3 text-xl">
          Editadas por último
        </h2>
        {stats.recent.length === 0 ? (
          <p className="retro">nenhuma publicação ainda.</p>
        ) : (
          <ul className="divide-y divide-dotted divide-rose rounded-sm border border-line bg-cream">
            {stats.recent.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <Link href={`/admin/posts/${p.id}`} className="link min-w-0 flex-1 truncate">
                  {p.title}
                </Link>
                <StatusBadge status={p.status} />
                <span className="retro">
                  {formatShortDate(p.updatedAt)} {formatTime(p.updatedAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
