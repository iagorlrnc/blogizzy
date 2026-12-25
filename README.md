# Blog da Izzy ✿

Blog público com painel administrativo, para compartilhar novidades, dicas e indicações com quem acompanha. Next.js 16 (App Router + Turbopack), React 19 e Tailwind v4. Roda inteiro na Cloudflare: Workers (via OpenNext), D1, R2 e KV, num único deploy.

- **Blog público:** visual retrô inspirado nos blogs dos anos 2000, com tons pastéis e pouca informação na tela.
- **Painel (`/admin`):** login, publicações (rascunho, publicado ou agendado), editor Tiptap com pré-visualização e salvamento automático, galeria de mídia no R2 e configurações.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Framework | Next.js 16 · React 19 · TypeScript strict |
| Estilo | Tailwind CSS v4 (tokens no `@theme` em `src/app/globals.css`) |
| Runtime | Cloudflare Workers via `@opennextjs/cloudflare` |
| Banco | Cloudflare D1 + Drizzle ORM (migrations em `migrations/`) |
| Imagens | Cloudflare R2 (servidas em `/media/<chave>`) |
| Rate limit do login | Cloudflare KV |
| Cache de páginas | R2 (cache incremental) + D1 (tags) do OpenNext |
| Editor | Tiptap 3 (conteúdo salvo em JSON e renderizado em HTML seguro) |
| Validação | Zod 4 |

## Rodando localmente

Requisitos: Node 20+ e pnpm 10+.

```bash
pnpm install
cp .dev.vars.example .dev.vars      # edite ADMIN_EMAIL / ADMIN_PASSWORD
pnpm db:migrate:local               # cria as tabelas no D1 local
pnpm db:seed:local                  # admin + 3 posts de exemplo
pnpm dev                            # http://localhost:3000 (Turbopack)
```

O painel fica em `/admin`. Entre com o e-mail e a senha do `.dev.vars`.

Para testar no runtime real do Workers (workerd), com D1, R2 e KV emulados:

```bash
pnpm preview                        # http://localhost:8787
```

> O `pnpm dev` e o `pnpm preview` usam o mesmo banco local em `.wrangler/state`.
> No Windows, o OpenNext recomenda WSL para o build. Funciona sem WSL, mas exibe um aviso.

## Deploy na Cloudflare

1. **Login no Wrangler**
   ```bash
   pnpm exec wrangler login
   ```

2. **Crie os recursos**
   ```bash
   pnpm exec wrangler d1 create blog-izzy-db
   pnpm exec wrangler r2 bucket create blog-izzy-media
   pnpm exec wrangler r2 bucket create blog-izzy-cache
   pnpm exec wrangler kv namespace create RATE_LIMIT
   ```

3. **Atualize o `wrangler.jsonc`**
   - Cole o `database_id` do D1 nas **duas** entradas de `d1_databases`. `DB` e `NEXT_TAG_CACHE_D1` apontam para o mesmo banco.
   - Cole o `id` do KV em `kv_namespaces`.
   - Troque `vars.SITE_URL` pela URL pública, por exemplo `https://blog-izzy.<sua-conta>.workers.dev` ou o seu domínio. Ela é usada no sitemap e no Open Graph.
   - Se mudar o `name` do worker, mude também `services[0].service`.

4. **Rode as migrations e o seed em produção**
   ```bash
   pnpm db:migrate:remote
   ADMIN_EMAIL=voce@exemplo.com ADMIN_PASSWORD='uma-senha-forte' ADMIN_NAME=Izzy pnpm db:seed:remote
   ```
   No PowerShell, defina as variáveis antes do comando:
   `$env:ADMIN_EMAIL="..."; $env:ADMIN_PASSWORD="..."; pnpm db:seed:remote`.
   Para inserir só os posts e as configurações de exemplo, sem mexer no admin: `pnpm exec tsx scripts/seed.ts --remote --content-only`.
   Rodar o seed de novo só atualiza a senha do admin. Posts e configurações existentes não são sobrescritos.

5. **Publique**
   ```bash
   pnpm run deploy
   ```
   Use `pnpm run deploy`: `pnpm deploy` sem o `run` é um comando nativo do pnpm (para workspaces) e não executa o script.

Depois de mudar bindings no `wrangler.jsonc`, rode `pnpm cf-typegen` para atualizar `cloudflare-env.d.ts`.

## Scripts

| Script | O que faz |
| --- | --- |
| `pnpm dev` | Next em modo dev com Turbopack, com os bindings da Cloudflare via `initOpenNextCloudflareForDev` |
| `pnpm build` | `next build --turbopack` |
| `pnpm preview` | Build do OpenNext + Workers local (wrangler) |
| `pnpm run deploy` | Build do OpenNext + deploy |
| `pnpm typecheck` | Gera os tipos de rotas e roda `tsc` |
| `pnpm db:generate` | Gera uma nova migration a partir de `src/lib/db/schema.ts` |
| `pnpm db:migrate:local` / `:remote` | Aplica as migrations no D1 |
| `pnpm db:seed:local` / `:remote` | Cria o admin e os posts de exemplo |
| `pnpm cf-typegen` | Gera os tipos dos bindings |

## Estrutura

```
src/
  app/
    (blog)/            páginas públicas: /, /post/[slug], /arquivo, /tag, /categoria, /sobre, /busca
    (admin)/admin/     login + (panel)/: dashboard, posts, editor, mídia, configurações
    api/               /api/posts, /api/auth/*, /api/admin/{posts,media,settings}
    media/[...key]/    serve imagens do R2
    sitemap.ts robots.ts
  components/blog/     PostArticle, Sidebar, PostList, Pagination, Ornament…
  components/admin/    PostEditor, RichEditor (Tiptap), MediaLibrary, SettingsForm…
  lib/db/              schema Drizzle, consultas públicas (com cache) e do painel
  lib/auth/            PBKDF2, sessões, rate limit em KV
  lib/r2/              upload/exclusão de mídia
  lib/content/         JSON do Tiptap → HTML seguro
  middleware.ts        protege /admin/* e /api/admin/*
migrations/            SQL gerado pelo drizzle-kit
scripts/seed.ts
open-next.config.ts
wrangler.jsonc
```

## Como funciona

**Autenticação.** As senhas usam PBKDF2-SHA256 com 100 mil iterações (Web Crypto) e salt por usuário. O cookie de sessão é `httpOnly`, `sameSite=lax` e `secure` em HTTPS, e guarda um token aleatório. No D1 fica só o hash SHA-256 desse token. O login tem rate limit no KV: 5 tentativas por e-mail e 10 por IP a cada 15 minutos. O `middleware.ts` barra quem chega sem cookie. A sessão é validada de fato no layout do painel e em cada rota `/api/admin`. As rotas de escrita também conferem o cabeçalho `Origin`.

**Conteúdo seguro.** O editor salva o JSON do Tiptap. O HTML (`content_html`) é gerado no servidor por `src/lib/content/render.ts`, que aceita só nós e marcas conhecidos, escapa todo o texto e aceita apenas links `http(s)`, `mailto`, `tel` e caminhos relativos. Qualquer outra coisa é descartada. O mesmo renderizador gera a pré-visualização do painel.

**Agendamento.** Um post agendado recebe `published_at` igual à hora marcada. O blog mostra posts `published` ou `scheduled` cujo `published_at` já passou, então não precisa de cron.

**Cache.** As páginas públicas renderizam a cada acesso, mas as consultas ao D1 passam por `unstable_cache` com as tags `posts` e `settings`:
- Ao salvar no painel, `revalidateTag` invalida o cache na hora.
- O cache também expira sozinho a cada 60 s, e é isso que faz os posts agendados aparecerem.
- Em produção, o cache fica no R2 (`blog-izzy-cache`) e as tags no D1. A configuração está no `open-next.config.ts`.

**Home em seções.** `src/components/blog/HomeSections.tsx` monta a home com cinco modelos que se alternam:
- **Moldura:** vitrine ornamentada com laço.
- **Gazeta:** jornal com colunas e selos de coração.
- **Em imagens:** polaroids com fita adesiva sobre xadrez vichy.
- **Cartão:** cartão rosa estilo Blogspot.
- **Leituras rápidas:** fitas coloridas.

Uma volta completa usa 12 posts, que é o tamanho da página. Nas páginas seguintes, a sequência começa por outro modelo. Posts sem capa ganham uma ilustração em SVG gerada a partir do slug (`PostCover.tsx`), com listras, xadrez, poá ou corações.

**Erros da API.** Todos seguem o formato `{ "error": { "code", "message", "details?" } }`. Erros de validação do Zod voltam com status 422 e os erros por campo em `details`.

## API

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/api/posts?page&perPage&tag&category&q` | Posts publicados (paginação) |
| GET | `/api/posts/:slug` | Um post publicado, com o anterior e o próximo |
| POST | `/api/auth/login` · `/api/auth/logout` | Sessão |
| GET, POST | `/api/admin/posts` | Listar (`?status&q`) e criar |
| GET, PUT, DELETE | `/api/admin/posts/:id` | Ler, atualizar e excluir |
| POST | `/api/admin/posts/:id/duplicate` | Duplicar como rascunho |
| GET, POST | `/api/admin/media` | Listar e enviar (multipart, campo `file`, até 8 MB) |
| DELETE | `/api/admin/media/:id` | Excluir do R2 e do D1 |
| GET, PUT | `/api/admin/settings` | Configurações do blog |
