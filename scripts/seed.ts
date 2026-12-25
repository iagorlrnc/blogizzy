/**
 * Seed: cria (ou atualiza a senha de) um usuário admin e insere 3 posts de
 * exemplo, categorias, tags e configurações padrão.
 *
 *   pnpm db:seed:local    → banco local do wrangler (usado em dev/preview)
 *   pnpm db:seed:remote   → banco D1 em produção
 *
 * Lê ADMIN_EMAIL, ADMIN_PASSWORD e ADMIN_NAME do ambiente ou do .dev.vars.
 */
import { execSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hashPassword } from "../src/lib/auth/password";
import { plainText, renderContent, truncateWords, type TiptapNode } from "../src/lib/content/render";
import { DEFAULT_SETTINGS } from "../src/lib/settings-defaults";

function loadDevVars() {
  if (!existsSync(".dev.vars")) return;
  for (const line of readFileSync(".dev.vars", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && m[1] && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2]!.replace(/^["']|["']$/g, "");
    }
  }
}

const q = (v: string | number | null | undefined) =>
  v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : `'${v.replace(/'/g, "''")}'`;

const p = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const h = (text: string): TiptapNode => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });
const quote = (text: string): TiptapNode => ({ type: "blockquote", content: [p(text)] });

const li = (text: string): TiptapNode => ({ type: "listItem", content: [p(text)] });
const ul = (...items: string[]): TiptapNode => ({ type: "bulletList", content: items.map(li) });
const ol = (...items: string[]): TiptapNode => ({ type: "orderedList", attrs: { start: 1 }, content: items.map(li) });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });

const SAMPLE_POSTS: { title: string; slug: string; category: string; tags: string[]; daysAgo: number; doc: TiptapNode }[] = [
  {
    title: "5 livros curtos para retomar o hábito de leitura",
    slug: "5-livros-curtos-para-retomar-o-habito-de-leitura",
    category: "Livros",
    tags: ["indicações", "leitura"],
    daysAgo: 1,
    doc: doc(
      p("Quem está há um tempo sem ler costuma travar nos livros longos. Por isso, separamos sugestões de leitura rápida, que dá para terminar em uma semana sem pressa."),
      h("Como escolhemos"),
      ul("menos de 200 páginas", "linguagem acessível", "histórias que prendem logo nos primeiros capítulos"),
      h("Dica para não desistir"),
      p("Defina um horário fixo, mesmo que seja de 15 minutos, e deixe o livro sempre à vista. A constância vale mais do que a quantidade de páginas."),
      quote("Ler um pouco todo dia é melhor do que ler muito de vez em quando."),
    ),
  },
  {
    title: "Guia rápido: como montar um guarda-roupa cápsula",
    slug: "guia-rapido-como-montar-um-guarda-roupa-capsula",
    category: "Moda",
    tags: ["guias", "moda"],
    daysAgo: 4,
    doc: doc(
      p("O guarda-roupa cápsula reúne poucas peças que combinam entre si. A ideia é vestir bem com menos esforço e menos compras por impulso."),
      h("Passo a passo"),
      ol("separe as peças que você realmente usa", "escolha uma paleta de 3 a 4 cores base", "complete com poucas peças de destaque", "revise a cada estação"),
      p("Comece pelo que já tem: o objetivo é organizar, não comprar tudo de novo."),
    ),
  },
  {
    title: "Exposições em cartaz para visitar neste mês",
    slug: "exposicoes-em-cartaz-para-visitar-neste-mes",
    category: "Arte",
    tags: ["agenda", "arte"],
    daysAgo: 7,
    doc: doc(
      p("Reunimos dicas para aproveitar a programação cultural da cidade. Antes de ir, confira sempre o site oficial do espaço: horários e ingressos podem mudar."),
      h("Antes de sair de casa"),
      ul("verifique se é preciso reservar ingresso", "procure os dias de entrada gratuita", "chegue cedo para evitar filas"),
    ),
  },
  {
    title: "Playlist da semana: 10 músicas para estudar e trabalhar",
    slug: "playlist-da-semana-10-musicas-para-estudar-e-trabalhar",
    category: "Música",
    tags: ["música", "indicações"],
    daysAgo: 10,
    doc: doc(
      p("Músicas instrumentais e calmas ajudam a manter o foco. Nesta seleção, misturamos piano, lo-fi e trilhas sonoras de filmes."),
      { type: "horizontalRule" },
      p("Dica: use fones e mantenha o volume baixo. A música deve acompanhar a tarefa, não competir com ela."),
    ),
  },
  {
    title: "O que é o movimento slow fashion e como participar",
    slug: "o-que-e-o-movimento-slow-fashion-e-como-participar",
    category: "Moda",
    tags: ["moda", "sustentabilidade"],
    daysAgo: 14,
    doc: doc(
      p("Slow fashion é uma forma de consumir moda com mais consciência: menos peças, mais qualidade e atenção a quem produz."),
      h("Atitudes simples"),
      ul("conserte antes de descartar", "prefira brechós e marcas locais", "pesquise a origem das peças"),
    ),
  },
  {
    title: "Como organizar uma lista de leitura para o ano",
    slug: "como-organizar-uma-lista-de-leitura-para-o-ano",
    category: "Livros",
    tags: ["guias", "leitura"],
    daysAgo: 18,
    doc: doc(
      p("Uma lista de leitura ajuda a variar gêneros e a não ficar sem saber o que ler depois. Veja um método simples."),
      ol("anote livros que você já quer ler", "misture ficção, não ficção e poesia", "deixe espaço para indicações que surgirem", "acompanhe o progresso a cada mês"),
    ),
  },
  {
    title: "Agenda cultural: festivais de música do próximo mês",
    slug: "agenda-cultural-festivais-de-musica-do-proximo-mes",
    category: "Música",
    tags: ["agenda", "música"],
    daysAgo: 23,
    doc: doc(
      p("Separamos orientações para quem quer aproveitar os festivais da temporada com tranquilidade."),
      ul("compre ingressos apenas em canais oficiais", "planeje o transporte de ida e volta", "leve água e protetor solar"),
    ),
  },
  {
    title: "Tendências de cores para o verão",
    slug: "tendencias-de-cores-para-o-verao",
    category: "Moda",
    tags: ["moda", "tendências"],
    daysAgo: 28,
    doc: doc(
      p("Tons pastel, terrosos suaves e o vermelho em versões mais delicadas aparecem com força nesta estação."),
      quote("Tendência boa é a que conversa com o seu estilo."),
      p("Uma forma fácil de testar é começar pelos acessórios: lenços, bolsas e sapatos."),
    ),
  },
  {
    title: "5 filmes clássicos para ver no fim de semana",
    slug: "5-filmes-classicos-para-ver-no-fim-de-semana",
    category: "Cultura",
    tags: ["indicações", "cinema"],
    daysAgo: 33,
    doc: doc(
      p("Clássicos que continuam atuais e são ótimos para quem quer começar a conhecer a história do cinema."),
      p("Monte uma sessão em casa, desligue as notificações e aproveite."),
    ),
  },
  {
    title: "Como cuidar de livros antigos e mantê-los conservados",
    slug: "como-cuidar-de-livros-antigos-e-mante-los-conservados",
    category: "Livros",
    tags: ["guias", "leitura"],
    daysAgo: 39,
    doc: doc(
      p("Livros antigos pedem alguns cuidados para durar muitos anos."),
      ul("guarde longe da luz do sol direta", "evite lugares úmidos", "limpe a poeira com pincel macio", "não force a lombada ao abrir"),
    ),
  },
  {
    title: "Museus com visita virtual gratuita",
    slug: "museus-com-visita-virtual-gratuita",
    category: "Arte",
    tags: ["arte", "indicações"],
    daysAgo: 45,
    doc: doc(
      p("Muitos museus oferecem tours virtuais gratuitos, com acervos em alta resolução. É uma ótima forma de conhecer obras do mundo todo sem sair de casa."),
      p("Procure a seção de visita virtual ou coleção online no site oficial de cada museu."),
    ),
  },
  {
    title: "Novidades do blog: o que vem por aí",
    slug: "novidades-do-blog-o-que-vem-por-ai",
    category: "Novidades",
    tags: ["novidades"],
    daysAgo: 52,
    doc: doc(
      p("Este espaço vai reunir indicações, guias e a agenda cultural, sempre com textos curtos e diretos."),
      h("O que você vai encontrar"),
      ul("indicações de livros, filmes e músicas", "guias práticos de moda e organização", "agenda de exposições e eventos"),
      p("Volte sempre por aqui para acompanhar as novidades."),
    ),
  },
];

async function main() {
  loadDevVars();
  const target = process.argv.includes("--remote") ? "--remote" : "--local";
  // --content-only: só posts e configurações, sem criar/alterar o admin.
  const contentOnly = process.argv.includes("--content-only");
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME ?? "Admin";
  if (!contentOnly && (!email || !password)) throw new Error("Defina ADMIN_EMAIL e ADMIN_PASSWORD (no ambiente ou no .dev.vars).");
  if (!contentOnly && password!.length < 8) throw new Error("ADMIN_PASSWORD precisa ter ao menos 8 caracteres.");

  const now = Date.now();
  const sql: string[] = [];

  if (!contentOnly) {
  const passwordHash = await hashPassword(password!);
  sql.push(
    `INSERT INTO users (id, name, email, password_hash, created_at) VALUES (${q(crypto.randomUUID())}, ${q(name)}, ${q(email!.toLowerCase())}, ${q(passwordHash)}, ${now}) ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash, name = excluded.name;`,
  );
  }

  for (const [key, value] of Object.entries({ ...DEFAULT_SETTINGS, authorName: name })) {
    // Sem valor salvo, a assinatura segue o nome da autora (ver loadSettings).
    if (key === "siteByline") continue;
    sql.push(`INSERT OR IGNORE INTO settings (key, value) VALUES (${q(key)}, ${q(JSON.stringify(value))});`);
  }

  const slugOf = (s: string) =>
    s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  for (const post of SAMPLE_POSTS) {
    const catSlug = slugOf(post.category);
    sql.push(`INSERT OR IGNORE INTO categories (id, name, slug) VALUES (${q("cat-" + catSlug)}, ${q(post.category)}, ${q(catSlug)});`);
    const postId = "seed-" + post.slug;
    const publishedAt = now - post.daysAgo * 86_400_000;
    const text = plainText(post.doc);
    sql.push(
      `INSERT OR IGNORE INTO posts (id, title, slug, excerpt, content_json, content_html, status, category_id, published_at, created_at, updated_at) VALUES (${q(postId)}, ${q(post.title)}, ${q(post.slug)}, ${q(truncateWords(text, 160))}, ${q(JSON.stringify(post.doc))}, ${q(renderContent(post.doc))}, 'published', (SELECT id FROM categories WHERE slug = ${q(catSlug)}), ${publishedAt}, ${publishedAt}, ${publishedAt});`,
    );
    for (const tag of post.tags) {
      const tagSlug = slugOf(tag);
      sql.push(`INSERT OR IGNORE INTO tags (id, name, slug) VALUES (${q("tag-" + tagSlug)}, ${q(tag)}, ${q(tagSlug)});`);
      sql.push(`INSERT OR IGNORE INTO post_tags (post_id, tag_id) VALUES (${q(postId)}, (SELECT id FROM tags WHERE slug = ${q(tagSlug)}));`);
    }
  }

  const dir = mkdtempSync(join(tmpdir(), "blog-seed-"));
  const file = join(dir, "seed.sql");
  writeFileSync(file, sql.join("\n"));
  execSync(`pnpm exec wrangler d1 execute DB ${target} --file "${file}" --yes`, { stdio: "inherit" });
  console.log(`\n✿ Seed concluído (${target.slice(2)}). ${contentOnly ? "Somente conteúdo." : `Login: ${email}`}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
