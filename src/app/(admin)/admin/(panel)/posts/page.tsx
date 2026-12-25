import Link from "next/link";
import { PostRowActions } from "@/components/admin/PostRowActions";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { listAdminPosts } from "@/lib/db/admin";
import { getDb } from "@/lib/db/client";
import { formatShortDate, formatTime } from "@/lib/format";
import { PostListQuerySchema } from "@/lib/validation";

export const metadata = { title: "Publicações" };

const FILTERS = [
  { value: "", label: "todas" },
  { value: "published", label: "publicadas" },
  { value: "draft", label: "rascunhos" },
  { value: "scheduled", label: "agendadas" },
];

export default async function PostsPage({ searchParams }: PageProps<"/admin/posts">) {
  const raw = await searchParams;
  const parsed = PostListQuerySchema.safeParse({
    status: typeof raw.status === "string" && raw.status ? raw.status : undefined,
    q: typeof raw.q === "string" && raw.q ? raw.q : undefined,
  });
  const filter = parsed.success ? parsed.data : {};
  const items = await listAdminPosts(getDb(), filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl">Publicações</h1>
        <Link href="/admin/posts/new" className="btn">
          + nova publicação
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Filtrar por status" className="flex flex-wrap gap-1">
          {FILTERS.map((f) => {
            const active = (filter.status ?? "") === f.value;
            const qs = new URLSearchParams({ ...(f.value && { status: f.value }), ...(filter.q && { q: filter.q }) });
            return (
              <Link
                key={f.value}
                href={`/admin/posts${qs.size ? `?${qs}` : ""}`}
                aria-current={active ? "page" : undefined}
                className={`rounded-sm px-3 py-1 font-retro text-sm lowercase ${active ? "bg-blush text-wine" : "hover:bg-blush/50"}`}
              >
                {f.label}
              </Link>
            );
          })}
        </nav>
        <form role="search" className="flex gap-2">
          {filter.status && <input type="hidden" name="status" value={filter.status} />}
          <label htmlFor="q" className="sr-only">
            Buscar publicações
          </label>
          <input id="q" name="q" type="search" defaultValue={filter.q} placeholder="buscar por título…" className="field !w-56 !py-1.5 !text-sm" />
          <button type="submit" className="btn-ghost">
            buscar
          </button>
        </form>
      </div>

      {items.length === 0 ? (
        <p className="retro rounded-sm border border-dashed border-line p-8 text-center">nada por aqui.</p>
      ) : (
        <div className="overflow-x-auto rounded-sm border border-line bg-cream">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-line">
              <tr className="retro">
                <th scope="col" className="px-4 py-2 font-normal">título</th>
                <th scope="col" className="px-4 py-2 font-normal">status</th>
                <th scope="col" className="px-4 py-2 font-normal">data</th>
                <th scope="col" className="px-4 py-2 font-normal"><span className="sr-only">ações</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dotted divide-rose">
              {items.map((p) => {
                const date = p.status === "scheduled" ? p.scheduledAt : p.status === "published" ? p.publishedAt : p.updatedAt;
                return (
                  <tr key={p.id}>
                    <td className="max-w-xs px-4 py-3">
                      <Link href={`/admin/posts/${p.id}`} className="link block truncate">
                        {p.title}
                      </Link>
                      <span className="retro !text-xs">/{p.slug}{p.categoryName ? ` · ${p.categoryName}` : ""}</span>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    <td className="retro whitespace-nowrap px-4 py-3">
                      {date ? `${formatShortDate(date)} ${formatTime(date)}` : "—"}
                      {p.status === "draft" && <span className="block !text-xs">editado</span>}
                    </td>
                    <td className="px-4 py-3"><PostRowActions id={p.id} title={p.title} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
