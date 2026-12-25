import Link from "next/link";
import type { PublicPostSummary } from "@/lib/db/public";
import { formatLongDate, formatShortDate } from "@/lib/format";
import { Bow } from "./BowShape";
import { PostCover } from "./PostCover";

/**
 * A home é uma sequência de faixas que ocupam a largura toda da tela, cada
 * uma com fundo e "modelo" visual próprios (moldura, jornal, polaroids,
 * bloco dividido e fitas). Os modelos se alternam conforme a lista de posts.
 */

type P = PublicPostSummary;
const iso = (ms: number) => new Date(ms).toISOString();
const href = (p: P) => `/post/${p.slug}`;

/* ───────── utilitários visuais ───────── */

/** Faixa de ponta a ponta; o conteúdo fica num miolo largo e espaçado. */
function Band({ className = "", inner = "max-w-7xl", label, children }: { className?: string; inner?: string; label: string; children: React.ReactNode }) {
  return (
    <section aria-label={label} className={`w-full py-16 md:py-24 ${className}`}>
      <div className={`mx-auto px-5 md:px-10 ${inner}`}>{children}</div>
    </section>
  );
}

function HeartBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-grid h-14 w-16 place-items-center" aria-hidden="true">
      <svg viewBox="0 0 64 56" className="absolute inset-0 h-full w-full">
        <path d="M32 52S4 35 4 17A13 13 0 0 1 32 9a13 13 0 0 1 28 8c0 18-28 35-28 35Z" fill="var(--color-blush)" stroke="var(--color-wine)" strokeWidth="2" />
      </svg>
      <span className="relative -mt-1 font-retro text-[10px] font-bold uppercase leading-tight text-wine">{children}</span>
    </span>
  );
}

function Corner({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`absolute h-10 w-10 text-rose ${className}`} aria-hidden="true">
      <path d="M2 38V14C2 7 7 2 14 2h24M8 38V18c0-6 4-10 10-10h20" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="14" cy="14" r="3" fill="var(--color-berry)" />
    </svg>
  );
}

/* ───────── 1. Moldura (vitrine ornamentada) ───────── */

function FrameSection({ posts }: { posts: P[] }) {
  const p = posts[0]!;
  return (
    <Band label="Em destaque" className="stripes-soft">
      <div className="relative border-[6px] border-double border-line bg-cream p-4 shadow-[0_2px_10px_rgb(74_59_56/0.08)]">
        <Corner className="left-1 top-1" />
        <Corner className="right-1 top-1 rotate-90" />
        <Corner className="bottom-1 right-1 rotate-180" />
        <Corner className="bottom-1 left-1 -rotate-90" />
        <div className="relative px-4 pb-10 pt-12 sm:px-10 md:px-16">
          <div className="stitch absolute inset-x-6 top-5" aria-hidden="true" />
          <Bow className="absolute right-4 -top-9 h-24 w-20 rotate-[8deg] drop-shadow-[0_3px_3px_rgb(140_22_34/0.18)]" />
          <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
            <Link href={href(p)} tabIndex={-1} aria-hidden="true" className="tape mx-auto block w-full max-w-md rotate-[-2deg]">
              <span className="polaroid block">
                <PostCover coverUrl={p.coverUrl} seed={p.slug} className="aspect-[4/3] w-full" />
              </span>
            </Link>
            <div className="text-center md:text-left">
              <p className="font-script text-4xl text-berry">em destaque</p>
              <h2 className="mt-2 text-balance text-4xl leading-tight md:text-5xl lg:text-6xl">
                <Link href={href(p)} className="hover:text-berry">
                  {p.title}
                </Link>
              </h2>
              <p className="retro mt-4">
                <time dateTime={iso(p.publishedAt)}>{formatLongDate(p.publishedAt)}</time>
              </p>
              {p.excerpt && <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed md:mx-0 mx-auto">{p.excerpt}</p>}
              <Link href={href(p)} className="pill mt-8">
                continuar lendo ♡
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Band>
  );
}

/* ───────── 2. Jornal (últimas notícias em colunas) ───────── */

function NewspaperSection({ posts, edition }: { posts: P[]; edition: number }) {
  const [lead, ...side] = posts;
  if (!lead) return null;
  return (
    <Band label="Últimas notícias" className="bg-paper">
      <div className="bg-white/70 px-5 py-8 shadow-[0_1px_0_var(--color-line)] sm:px-10">
        <header className="border-y-4 border-double border-ink/70 py-3 text-center">
          <div className="retro flex items-center justify-between !text-[11px]">
            <span>edição nº {edition}</span>
            <span className="hidden sm:inline">· edição especial · edição especial · edição especial ·</span>
            <span>{formatShortDate(lead.publishedAt)}</span>
          </div>
          <p className="font-display text-4xl font-black uppercase tracking-tight text-ink sm:text-5xl md:text-6xl">Últimas Notícias</p>
        </header>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.7fr_1fr] lg:divide-x lg:divide-ink/20">
          <article className="min-w-0">
            <h2 className="text-balance font-display text-4xl uppercase leading-none text-ink md:text-5xl">
              <Link href={href(lead)} className="hover:text-wine">
                {lead.title}
              </Link>
            </h2>
            {lead.category && <p className="mt-2 font-script text-4xl text-berry">{lead.category.name}</p>}
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <Link href={href(lead)} tabIndex={-1} aria-hidden="true" className="block border border-ink/30 p-1">
                <PostCover coverUrl={lead.coverUrl} seed={lead.slug} className="aspect-[4/3] w-full sepia-[.15]" />
              </Link>
              <div className="text-[1.0625rem] leading-relaxed">
                <p className="first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-6xl first-letter:leading-[0.8] first-letter:text-wine">
                  {lead.excerpt}
                </p>
                <p className="retro mt-4">
                  <Link href={href(lead)} className="link">
                    leia a matéria completa →
                  </Link>
                </p>
              </div>
            </div>
          </article>

          <div className="space-y-6 border-t-2 border-ink/60 pt-6 lg:border-t-0 lg:pl-10 lg:pt-0">
            {side.map((p) => (
              <article key={p.id} className="flex gap-4 border-b border-dotted border-ink/25 pb-6 last:border-0">
                <Link href={href(p)} tabIndex={-1} aria-hidden="true" className="w-28 shrink-0 self-start border border-ink/30 p-0.5">
                  <PostCover coverUrl={p.coverUrl} seed={p.slug} className="aspect-square w-full" />
                </Link>
                <div className="min-w-0">
                  <h3 className="font-display text-xl font-bold leading-snug text-ink underline decoration-ink/40 underline-offset-4">
                    <Link href={href(p)} className="hover:text-wine">
                      {p.title}
                    </Link>
                  </h3>
                  <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-muted">{p.excerpt}</p>
                </div>
              </article>
            ))}
            <div className="flex justify-center gap-3 pt-2">
              <HeartBadge>leia</HeartBadge>
              <HeartBadge>salve</HeartBadge>
              <HeartBadge>envie</HeartBadge>
            </div>
          </div>
        </div>
      </div>
    </Band>
  );
}

/* ───────── 3. Em imagens (polaroids com fita) ───────── */

const TILT = ["rotate-[-3deg]", "rotate-[2deg] md:translate-y-8", "rotate-[-1.5deg]"];

function AlbumSection({ posts }: { posts: P[] }) {
  return (
    <Band label="Em imagens" className="gingham">
      <h2 className="mb-14 text-center font-script text-6xl text-wine">em imagens</h2>
      <ul className="grid gap-12 sm:grid-cols-3 sm:gap-8 lg:gap-14">
        {posts.map((p, i) => (
          <li key={p.id} className={`tape mx-auto w-full max-w-[320px] transition-transform hover:rotate-0 ${TILT[i % TILT.length]}`}>
            <Link href={href(p)} className="polaroid block !pb-4">
              <PostCover coverUrl={p.coverUrl} seed={p.slug} className="aspect-square w-full" />
              <span className="mt-4 block text-center font-script text-3xl leading-tight text-wine">{p.title}</span>
              <span className="retro mt-1 block text-center !text-[11px]">{formatShortDate(p.publishedAt)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Band>
  );
}

/* ───────── 4. Bloco dividido (imagem | texto, de ponta a ponta) ───────── */

function SplitSection({ posts, flip }: { posts: P[]; flip: boolean }) {
  return (
    <>
      {posts.map((p) => (
        <section key={p.id} aria-label={p.title} className="grid w-full md:grid-cols-2">
          <Link href={href(p)} tabIndex={-1} aria-hidden="true" className={`block min-h-[320px] md:min-h-[520px] ${flip ? "md:order-2" : ""}`}>
            <PostCover coverUrl={p.coverUrl} seed={p.slug} className="h-full w-full" />
          </Link>
          <div className="flex items-center bg-blush px-6 py-14 md:px-16 lg:px-24">
            <div className="max-w-xl">
              <p className="font-retro text-sm uppercase tracking-wider text-wine">
                <time dateTime={iso(p.publishedAt)}>{formatLongDate(p.publishedAt)}</time>
              </p>
              <h2 className="mt-3 font-display text-4xl uppercase leading-tight md:text-5xl">
                <Link href={href(p)} className="hover:text-ink">
                  {p.title}
                </Link>
              </h2>
              <p className="mt-6 text-lg font-medium leading-relaxed text-ink">{p.excerpt}</p>
              <p aria-hidden="true" className="my-6 tracking-[0.6em] text-wine">✿ · ✿ · ✿</p>
              <p className="flex flex-wrap items-center gap-4">
                <Link href={href(p)} className="pill">
                  ler publicação completa
                </Link>
                {p.category && (
                  <Link href={`/categoria/${p.category.slug}`} className="retro !text-ink underline decoration-wine underline-offset-4">
                    em {p.category.name}
                  </Link>
                )}
              </p>
            </div>
          </div>
        </section>
      ))}
    </>
  );
}

/* ───────── 5. Fitas (leituras rápidas em etiquetas) ───────── */

const RIBBONS = [
  "bg-blush text-wine rotate-[-2deg]",
  "bg-ink text-cream rotate-[1deg]",
  "bg-wine text-cream rotate-[-1deg]",
  "bg-cream text-wine border border-rose rotate-[2deg]",
];

function RibbonsSection({ posts }: { posts: P[] }) {
  return (
    <Band label="Leituras rápidas" className="bg-cream">
      <div className="grid items-center gap-10 md:grid-cols-[260px_1fr]">
        <div className="text-center md:text-left">
          <h2 className="font-script text-6xl text-wine">leituras rápidas</h2>
          <p className="retro mt-2">mais publicações para você</p>
        </div>
        <ul className="grid gap-5 lg:grid-cols-2">
          {posts.map((p, i) => (
            <li key={p.id} className="flex justify-center md:justify-start">
              <Link
                href={href(p)}
                className={`inline-block px-6 py-3 font-display text-lg uppercase tracking-wide shadow-[0_2px_4px_rgb(74_59_56/0.18)] transition-transform hover:rotate-0 hover:scale-[1.02] md:text-xl ${RIBBONS[i % RIBBONS.length]}`}
              >
                {p.title}
                <span className="ml-3 font-retro text-xs normal-case opacity-80">{formatShortDate(p.publishedAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Band>
  );
}

/* ───────── montagem ───────── */

const MODELS = [
  { take: 1, render: (p: P[]) => <FrameSection posts={p} /> },
  { take: 3, render: (p: P[], n: number) => <NewspaperSection posts={p} edition={n} /> },
  { take: 3, render: (p: P[]) => <AlbumSection posts={p} /> },
  { take: 1, render: (p: P[], n: number) => <SplitSection posts={p} flip={n % 2 === 0} /> },
  { take: 4, render: (p: P[]) => <RibbonsSection posts={p} /> },
] as const;

/** Quantos posts uma "volta" completa pelos modelos consome. */
export const POSTS_PER_HOME_PAGE = MODELS.reduce((n, m) => n + m.take, 0);

export function HomeSections({ posts, page }: { posts: P[]; page: number }) {
  const sections: React.ReactNode[] = [];
  let cursor = 0;
  // Nas páginas seguintes, começa por um modelo diferente para variar.
  let model = (page - 1) % MODELS.length;
  while (cursor < posts.length) {
    const m = MODELS[model % MODELS.length]!;
    const chunk = posts.slice(cursor, cursor + m.take);
    cursor += m.take;
    sections.push(
      <div key={cursor} className="fade-in">
        {m.render(chunk, (page - 1) * MODELS.length + sections.length + 1)}
      </div>,
    );
    model++;
  }
  return <>{sections}</>;
}
