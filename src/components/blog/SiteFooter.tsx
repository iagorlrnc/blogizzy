import Link from "next/link";
import { groupByMonth, type PublicPostSummary } from "@/lib/db/public";
import { MONTHS } from "@/lib/format";
import type { SiteSettings } from "@/lib/settings-defaults";

interface Props {
  settings: SiteSettings;
  posts: PublicPostSummary[];
  tags: { name: string; slug: string; count: number }[];
}

const footLink = "text-blush underline decoration-rose/60 underline-offset-4 transition-colors hover:text-white hover:decoration-white";

/** Rodapé largo e escuro: sobre o blog, arquivo e assuntos lado a lado. */
export function SiteFooter({ settings, posts, tags }: Props) {
  const archive = groupByMonth(posts);
  const year = new Date().getFullYear();

  return (
    <footer className="w-full bg-ink text-cream">
      <div aria-hidden="true" className="scallop rotate-180 bg-cream" />
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-3 md:px-10">
        <section>
          <h2 className="mb-4 font-display text-2xl italic !text-blush">sobre o blog</h2>
          <div className="flex items-start gap-4">
            {settings.aboutPhotoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={settings.aboutPhotoUrl} alt="" className="polaroid h-24 w-24 shrink-0 rotate-[-3deg] object-cover" width={96} height={96} />
            )}
            <p className="leading-relaxed text-cream/90">{settings.aboutText}</p>
          </div>
          <p className="mt-4 font-retro text-sm lowercase">
            <Link href="/sobre" className={footLink}>
              leia mais →
            </Link>
          </p>
          {settings.socialLinks.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-x-4 font-retro text-sm lowercase">
              {settings.socialLinks.map((l) => (
                <li key={l.url}>
                  <a href={l.url} className={footLink} rel="me noopener noreferrer" target="_blank">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="mb-4 font-display text-2xl italic !text-blush">arquivo</h2>
          <ul className="space-y-1">
            {archive.map((y, i) => (
              <li key={y.year}>
                <details open={i === 0} className="group/year">
                  <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                    <span aria-hidden="true" className="inline-block w-4 text-rose transition-transform group-open/year:rotate-90">
                      ▸
                    </span>
                    {y.year} <span className="font-retro text-sm text-cream/70">({y.months.reduce((n, m) => n + m.posts.length, 0)})</span>
                  </summary>
                  <ul className="ml-4 mt-1 space-y-0.5">
                    {y.months.map((m) => (
                      <li key={m.month}>
                        <Link href={`/arquivo#${y.year}-${m.month + 1}`} className={footLink}>
                          {MONTHS[m.month]}
                        </Link>{" "}
                        <span className="font-retro text-sm text-cream/70">({m.posts.length})</span>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-4 font-display text-2xl italic !text-blush">assuntos</h2>
          <ul className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <li key={t.slug}>
                <Link
                  href={`/tag/${t.slug}`}
                  className="inline-block rounded-full border border-rose/50 px-3 py-1 font-retro text-sm lowercase text-blush transition-colors hover:bg-blush hover:text-ink"
                >
                  {t.name} <span className="opacity-70">({t.count})</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="border-t border-cream/15 px-6 py-6 text-center font-retro text-sm lowercase text-cream/75">
        © {year} <span className="normal-case">{settings.siteTitle}</span> · por <span className="normal-case">{settings.authorName}</span>
      </p>
    </footer>
  );
}
