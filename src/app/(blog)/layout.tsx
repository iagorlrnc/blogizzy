import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/blog/SiteFooter";
import { getSettings, listAllPosts, listTagsWithCount } from "@/lib/db/public";
import { siteUrl } from "@/lib/site";

// As páginas são renderizadas por requisição, mas as consultas ao D1 ficam
// em cache (unstable_cache) e são invalidadas pelo painel ao publicar.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: s.siteTitle, template: `%s · ${s.siteTitle}` },
    description: s.siteSubtitle,
    openGraph: { type: "website", siteName: s.siteTitle, locale: "pt_BR", title: s.siteTitle, description: s.siteSubtitle },
  };
}

const NAV = [
  { href: "/", label: "início" },
  { href: "/arquivo", label: "arquivo" },
  { href: "/sobre", label: "sobre" },
  { href: "/busca", label: "busca" },
];

export default async function BlogLayout({ children }: { children: React.ReactNode }) {
  const [settings, posts, tags] = await Promise.all([getSettings(), listAllPosts(), listTagsWithCount()]);
  // Categorias que têm posts, para a faixa abaixo do cabeçalho.
  const categories = [...new Map(posts.filter((p) => p.category).map((p) => [p.category!.slug, p.category!])).values()].sort((a, b) =>
    a.name.localeCompare(b.name, "pt-BR"),
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-cream focus:px-3 focus:py-2">
        pular para o conteúdo
      </a>

      <header className="hero twill relative w-full overflow-hidden bg-hero-fabric px-4 pb-12 pt-14 text-center md:pb-16 md:pt-16">
        {/* fita que desce do topo e passa pelo furo da etiqueta */}
        <span aria-hidden="true" className="absolute left-1/2 top-0 z-10 h-[4.9rem] w-3 -translate-x-1/2 rounded-b-[2px] bg-hero-ribbon shadow-[1px_0_0_rgb(0_0_0/0.15)] md:h-[5.4rem]" />
        <div className="relative mx-auto w-full max-w-3xl rotate-[-1deg] rounded-[3px] bg-hero-card px-6 pb-9 pt-16 shadow-[0_18px_40px_-18px_rgb(140_22_34/0.45),0_2px_6px_rgb(140_22_34/0.12)] md:px-14 md:pb-12 md:pt-20">
          <span aria-hidden="true" className="absolute left-1/2 top-6 h-3 w-16 -translate-x-1/2 rounded-[2px] bg-hero-fabric/70 shadow-[inset_0_1px_3px_rgb(140_22_34/0.35)] md:top-7" />
          <Link href="/" className="inline-block">
            <h1 className="font-display text-5xl font-black uppercase leading-[0.95] tracking-tight text-hero-red sm:text-6xl md:text-7xl lg:text-8xl">
              {settings.siteTitle}
            </h1>
          </Link>
          {settings.siteByline && (
            <p className="mt-3 font-script text-3xl text-hero-ribbon md:text-4xl">{settings.siteByline}</p>
          )}
          {settings.siteSubtitle && (
            <p className="mx-auto mt-4 max-w-md text-balance font-serif text-sm leading-relaxed text-hero-ribbon/85 md:text-base">{settings.siteSubtitle}</p>
          )}
        </div>
      </header>

      <nav aria-label="Principal" className="sticky top-0 z-40 w-full bg-hero-ribbon text-hero-card shadow-[0_2px_10px_rgb(140_22_34/0.25)]">
        <div className="mx-auto flex h-12 max-w-7xl items-center justify-between gap-4 px-4 md:h-14 md:px-10">
          <ul className="flex items-center gap-4 font-retro text-[11px] uppercase tracking-[0.22em] md:gap-8 md:text-xs">
            {NAV.filter((n) => n.href !== "/busca").map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="py-2 transition-colors hover:text-white hover:underline hover:decoration-1 hover:underline-offset-[6px]">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/" className="hidden font-display text-lg italic text-white/95 lg:block" aria-hidden="true" tabIndex={-1}>
            {settings.siteTitle}
          </Link>
          <Link
            href="/busca"
            className="flex items-center gap-2 rounded-full border border-hero-card/40 px-3 py-1 font-retro text-[11px] uppercase tracking-[0.22em] transition-colors hover:bg-hero-card hover:text-hero-ribbon md:text-xs"
          >
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="m13 13 4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            busca
          </Link>
        </div>
      </nav>

      {categories.length > 0 && (
        <nav aria-label="Categorias" className="w-full border-b border-hero-red/15 bg-cream">
          <ul className="mx-auto flex max-w-7xl items-center gap-x-2 overflow-x-auto whitespace-nowrap px-4 py-3 md:justify-center md:gap-x-3 md:py-4">
            {categories.map((c, i) => (
              <li key={c.slug} className="flex items-center gap-x-2 md:gap-x-3">
                {i > 0 && (
                  // Ícone do Flaticon: a licença exige o crédito que está no rodapé.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src="/img/laco-categorias.png" alt="" aria-hidden="true" width={128} height={128} className="h-5 w-5 shrink-0 object-contain" />
                )}
                <Link
                  href={`/categoria/${c.slug}`}
                  className="rounded-full px-3 py-1 font-display text-base italic text-ink transition-colors hover:bg-hero-card hover:text-hero-red md:text-lg"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <main id="conteudo" className="w-full flex-1">
        {children}
      </main>

      <SiteFooter settings={settings} posts={posts} tags={tags} />
    </div>
  );
}
