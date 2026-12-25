import Link from "next/link";

/** "← mais antigas | mais recentes →", como nos blogs antigos. */
export function Pagination({ page, pages, basePath, query = {} }: { page: number; pages: number; basePath: string; query?: Record<string, string> }) {
  if (pages <= 1) return null;
  const href = (n: number) => {
    const qs = new URLSearchParams({ ...query, ...(n > 1 && { page: String(n) }) });
    return `${basePath}${qs.size ? `?${qs}` : ""}`;
  };
  return (
    <nav aria-label="Paginação" className="retro mt-10 flex items-center justify-center gap-3">
      {page < pages ? (
        <Link href={href(page + 1)} className="link" rel="next">
          ← mais antigas
        </Link>
      ) : (
        <span aria-hidden="true" className="opacity-50">← mais antigas</span>
      )}
      <span aria-hidden="true">|</span>
      {page > 1 ? (
        <Link href={href(page - 1)} className="link" rel="prev">
          mais recentes →
        </Link>
      ) : (
        <span aria-hidden="true" className="opacity-50">mais recentes →</span>
      )}
    </nav>
  );
}
