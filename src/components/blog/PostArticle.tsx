import Link from "next/link";
import { formatLongDate, formatTime } from "@/lib/format";
import { Ornament } from "./Ornament";

export interface PostArticleProps {
  title: string;
  slug?: string;
  publishedAt: number;
  coverUrl: string | null;
  contentHtml: string;
  category: { name: string; slug: string } | null;
  tags: { name: string; slug: string }[];
  authorName: string;
  /** Na pré-visualização do painel os links ficam inertes. */
  preview?: boolean;
}

/**
 * O post como aparece no blog. Também é usado na pré-visualização do
 * painel, por isso não busca dados: só recebe props.
 * contentHtml sempre vem do renderizador com whitelist (lib/content/render).
 */
export function PostArticle(p: PostArticleProps) {
  const TagLink = ({ href, children }: { href: string; children: React.ReactNode }) =>
    p.preview ? <span className="link">{children}</span> : <Link href={href} className="link">{children}</Link>;

  return (
    <article className="fade-in">
      <header className="mb-8 text-center">
        <p className="retro mb-3">
          <time dateTime={new Date(p.publishedAt).toISOString()}>{formatLongDate(p.publishedAt)}</time>
        </p>
        <h1 className="text-balance text-4xl md:text-[2.75rem]">{p.title}</h1>
        {p.category && (
          <p className="retro mt-3">
            em <TagLink href={`/categoria/${p.category.slug}`}>{p.category.name}</TagLink>
          </p>
        )}
      </header>

      {p.coverUrl && (
        <figure className="tape mx-auto mb-10 w-fit max-w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.coverUrl} alt="" className="polaroid mx-auto max-h-[520px] w-auto max-w-full object-cover" />
        </figure>
      )}

      <div className="post-content" dangerouslySetInnerHTML={{ __html: p.contentHtml }} />

      <footer className="mt-12">
        <Ornament kind="heart" className="mb-4" />
        <p className="retro text-center">
          postado por <span className="normal-case">{p.authorName}</span> às {formatTime(p.publishedAt)}
          {p.slug && !p.preview && (
            <>
              {" · "}
              <Link href={`/post/${p.slug}`} className="link">
                ♡ link permanente
              </Link>
            </>
          )}
        </p>
        {p.tags.length > 0 && (
          <p className="retro mt-2 text-center">
            assuntos:{" "}
            {p.tags.map((t, i) => (
              <span key={t.slug}>
                {i > 0 && ", "}
                <TagLink href={`/tag/${t.slug}`}>{t.name}</TagLink>
              </span>
            ))}
          </p>
        )}
      </footer>
    </article>
  );
}
