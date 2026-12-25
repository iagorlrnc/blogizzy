"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PostArticle } from "@/components/blog/PostArticle";
import { api, ClientApiError } from "@/lib/client/api";
import { plainText, renderContent, type TiptapNode } from "@/lib/content/render";
import type { PostStatus } from "@/lib/db/schema";
import { formatTime, fromLocalInput, toLocalInput } from "@/lib/format";
import { slugify } from "@/lib/slug";
import type { EditorPost } from "./editor-types";
import { MediaPicker } from "./MediaPicker";
import { RichEditor } from "./RichEditor";

interface Props {
  initial: EditorPost;
  categories: string[];
  tagSuggestions: string[];
  authorName: string;
}

type SaveState = "idle" | "dirty" | "saving" | "saved" | "error";

const AUTOSAVE_MS = 2500;

export function PostEditor({ initial, categories, tagSuggestions, authorName }: Props) {
  const router = useRouter();
  const [post, setPost] = useState<EditorPost>(initial);
  const [savedStatus, setSavedStatus] = useState<PostStatus>(initial.status);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const [tagsText, setTagsText] = useState(initial.tags.join(", "));
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [save, setSave] = useState<SaveState>("idle");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});
  const [coverPicker, setCoverPicker] = useState(false);

  const postRef = useRef(post);
  postRef.current = post;
  const idRef = useRef(initial.id);
  const savedStatusRef = useRef(savedStatus);
  savedStatusRef.current = savedStatus;
  const savingRef = useRef<Promise<unknown> | null>(null);

  const update = useCallback(<K extends keyof EditorPost>(key: K, value: EditorPost[K]) => {
    setPost((p) => ({ ...p, [key]: value }));
    setSave("dirty");
  }, []);

  const persist = useCallback(
    async (override?: Partial<EditorPost>) => {
      if (savingRef.current) await savingRef.current.catch(() => {});
      const current = { ...postRef.current, ...override };
      const body = JSON.stringify({
        title: current.title.trim() || "Sem título",
        slug: current.slug,
        excerpt: current.excerpt,
        content: current.content,
        coverUrl: current.coverUrl,
        status: current.status,
        scheduledAt: current.status === "scheduled" && current.scheduledAt ? new Date(current.scheduledAt).toISOString() : null,
        // A data de publicação só é editável em posts que já estão publicados.
        publishedAt:
          current.status === "published" && savedStatusRef.current === "published" && current.publishedAt
            ? new Date(current.publishedAt).toISOString()
            : null,
        category: current.category,
        tags: current.tags,
        seoTitle: current.seoTitle,
        seoDescription: current.seoDescription,
      });
      setSave("saving");
      setError(null);
      const request = idRef.current
        ? api<{ post: { id: string; slug: string; status: PostStatus; publishedAt: string | null } }>(
            `/api/admin/posts/${idRef.current}`,
            { method: "PUT", body },
          )
        : api<{ post: { id: string; slug: string; status: PostStatus; publishedAt: string | null } }>("/api/admin/posts", {
            method: "POST",
            body,
          });
      savingRef.current = request;
      try {
        const { post: saved } = await request;
        const isNew = !idRef.current;
        idRef.current = saved.id;
        setPost((p) => ({
          ...p,
          ...override,
          id: saved.id,
          slug: saved.slug,
          publishedAt: saved.publishedAt ? new Date(saved.publishedAt).getTime() : null,
        }));
        setSavedStatus(saved.status);
        setFieldErrors({});
        setSave("saved");
        setSavedAt(Date.now());
        if (isNew) window.history.replaceState(null, "", `/admin/posts/${saved.id}`);
        return true;
      } catch (e) {
        setSave("error");
        setError(e instanceof Error ? e.message : "Falha ao salvar.");
        if (e instanceof ClientApiError && e.details) setFieldErrors(e.details);
        return false;
      } finally {
        savingRef.current = null;
      }
    },
    [],
  );

  // Salvamento automático: só para rascunhos (para não publicar sem querer).
  useEffect(() => {
    if (save !== "dirty" || savedStatus !== "draft" || post.status !== "draft") return;
    if (!post.title.trim() && plainText(post.content).length === 0) return;
    const t = setTimeout(() => void persist(), AUTOSAVE_MS);
    return () => clearTimeout(t);
  }, [post, save, savedStatus, persist]);

  // Aviso ao sair com alterações não salvas.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (save === "dirty" || save === "saving") e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [save]);

  function onTitle(value: string) {
    setPost((p) => ({ ...p, title: value, slug: slugTouched ? p.slug : slugify(value) }));
    setSave("dirty");
  }

  function onTags(value: string) {
    setTagsText(value);
    update(
      "tags",
      value
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await persist();
    if (ok) router.refresh();
  }

  async function remove() {
    if (!idRef.current) return router.push("/admin/posts");
    if (!window.confirm("Excluir esta publicação? Não dá para desfazer.")) return;
    await api(`/api/admin/posts/${idRef.current}`, { method: "DELETE" });
    router.push("/admin/posts");
    router.refresh();
  }

  const previewHtml = useMemo(() => (tab === "preview" ? renderContent(post.content) : ""), [tab, post.content]);
  const err = (k: string) => fieldErrors[k]?.[0];

  const statusText: Record<SaveState, string> = {
    idle: idRef.current ? "sem alterações" : "novo post",
    dirty: savedStatus === "draft" ? "alterações não salvas…" : "alterações não salvas",
    saving: "salvando…",
    saved: savedAt ? `salvo às ${formatTime(savedAt)}` : "salvo",
    error: "erro ao salvar",
  };

  const actionLabel =
    post.status === "published" ? (savedStatus === "published" ? "atualizar" : "publicar") : post.status === "scheduled" ? "agendar" : "salvar rascunho";

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]" noValidate>
      <div className="min-w-0 space-y-5">
        <div className="flex items-center gap-2 border-b border-line" role="tablist" aria-label="Modo do editor">
          {(["edit", "preview"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`-mb-px border-b-2 px-3 py-2 font-retro text-sm lowercase ${
                tab === t ? "border-wine text-wine" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {t === "edit" ? "escrever" : "pré-visualizar"}
            </button>
          ))}
        </div>

        <div hidden={tab !== "edit"} className="space-y-5">
          <div>
            <label htmlFor="title" className="label">
              título
            </label>
            <input
              id="title"
              value={post.title}
              onChange={(e) => onTitle(e.target.value)}
              className="field !font-display !text-2xl"
              placeholder="Um título bonito"
              aria-invalid={Boolean(err("title"))}
              aria-describedby={err("title") ? "title-error" : undefined}
              required
            />
            {err("title") && (
              <p id="title-error" className="mt-1 text-sm text-wine">
                {err("title")}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="slug" className="label">
              endereço (slug)
            </label>
            <div className="flex items-center rounded-sm border border-line bg-white/70 focus-within:border-berry">
              <span className="pl-3 font-retro text-sm text-muted">/post/</span>
              <input
                id="slug"
                value={post.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  update("slug", slugify(e.target.value) + (e.target.value.endsWith("-") ? "-" : ""));
                }}
                onBlur={() => update("slug", slugify(post.slug || post.title))}
                className="w-full bg-transparent px-1 py-2 font-retro text-sm outline-none"
                aria-invalid={Boolean(err("slug"))}
              />
            </div>
            {err("slug") && <p className="mt-1 text-sm text-wine">{err("slug")}</p>}
          </div>

          <div>
            <label htmlFor="excerpt" className="label">
              resumo <span className="normal-case">(opcional, aparece na lista de posts)</span>
            </label>
            <textarea
              id="excerpt"
              value={post.excerpt}
              onChange={(e) => update("excerpt", e.target.value)}
              rows={2}
              maxLength={300}
              className="field"
            />
          </div>

          <div>
            <span className="label" id="content-label">
              conteúdo
            </span>
            <RichEditor initialContent={initial.content} onChange={(doc) => update("content", doc)} />
          </div>
        </div>

        {tab === "preview" && (
          <div className="rounded-sm border border-line bg-cream px-6 py-10 md:px-12">
            <PostArticle
              preview
              title={post.title || "Sem título"}
              publishedAt={post.status === "scheduled" && post.scheduledAt ? post.scheduledAt : post.publishedAt ?? Date.now()}
              coverUrl={post.coverUrl}
              contentHtml={previewHtml}
              category={post.category ? { name: post.category, slug: slugify(post.category) } : null}
              tags={post.tags.map((t) => ({ name: t, slug: slugify(t) }))}
              authorName={authorName}
            />
          </div>
        )}
      </div>

      <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <section className="rounded-sm border border-line bg-cream p-4">
          <p role="status" aria-live="polite" className={`retro mb-3 ${save === "error" ? "!text-wine" : ""}`}>
            ● {statusText[save]}
          </p>
          <fieldset>
            <legend className="label">status</legend>
            <div className="space-y-1.5">
              {(
                [
                  ["draft", "rascunho"],
                  ["published", "publicado"],
                  ["scheduled", "agendado"],
                ] as const
              ).map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="status"
                    value={value}
                    checked={post.status === value}
                    onChange={() => update("status", value)}
                    className="accent-wine"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          {post.status === "scheduled" && (
            <div className="mt-3">
              <label htmlFor="scheduledAt" className="label">
                publicar em (horário de brasília)
              </label>
              <input
                id="scheduledAt"
                type="datetime-local"
                value={toLocalInput(post.scheduledAt)}
                onChange={(e) => update("scheduledAt", fromLocalInput(e.target.value)?.getTime() ?? null)}
                className="field !text-sm"
                aria-invalid={Boolean(err("scheduledAt"))}
              />
              {err("scheduledAt") && <p className="mt-1 text-sm text-wine">{err("scheduledAt")}</p>}
            </div>
          )}
          {post.status === "published" && savedStatus === "published" && post.publishedAt && (
            <div className="mt-3">
              <label htmlFor="publishedAt" className="label">
                data de publicação
              </label>
              <input
                id="publishedAt"
                type="datetime-local"
                value={toLocalInput(post.publishedAt)}
                onChange={(e) => update("publishedAt", fromLocalInput(e.target.value)?.getTime() ?? null)}
                className="field !text-sm"
              />
            </div>
          )}
          {error && (
            <p role="alert" className="mt-3 rounded-sm bg-blush/60 px-2 py-1.5 text-sm text-wine">
              {error}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="submit" className="btn flex-1" disabled={save === "saving"}>
              {actionLabel}
            </button>
            {post.id && savedStatus !== "draft" && post.slug && (
              <a href={`/post/${post.slug}`} target="_blank" rel="noreferrer" className="btn-ghost">
                ver ↗
              </a>
            )}
          </div>
        </section>

        <section className="space-y-3 rounded-sm border border-line bg-cream p-4">
          <span className="label">imagem de capa</span>
          {post.coverUrl ? (
            <div className="space-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={post.coverUrl} alt="Capa atual" className="aspect-video w-full object-cover" />
              <div className="flex gap-2">
                <button type="button" className="btn-ghost flex-1" onClick={() => setCoverPicker(true)}>
                  trocar
                </button>
                <button type="button" className="btn-danger" onClick={() => update("coverUrl", null)}>
                  remover
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="btn-ghost w-full" onClick={() => setCoverPicker(true)}>
              escolher ou enviar imagem
            </button>
          )}
        </section>

        <section className="space-y-3 rounded-sm border border-line bg-cream p-4">
          <div>
            <label htmlFor="category" className="label">
              categoria
            </label>
            <input
              id="category"
              list="category-list"
              value={post.category}
              onChange={(e) => update("category", e.target.value)}
              className="field !text-sm"
              placeholder="ex.: Livros"
            />
            <datalist id="category-list">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div>
            <label htmlFor="tags" className="label">
              tags (separadas por vírgula)
            </label>
            <input id="tags" value={tagsText} onChange={(e) => onTags(e.target.value)} className="field !text-sm" placeholder="cotidiano, leituras" />
            {tagSuggestions.length > 0 && (
              <p className="mt-1 text-xs text-muted">
                existentes:{" "}
                {tagSuggestions.slice(0, 12).map((t, i) => (
                  <span key={t}>
                    {i > 0 && ", "}
                    <button
                      type="button"
                      className="underline decoration-dotted hover:text-wine"
                      onClick={() => !post.tags.includes(t) && onTags([...post.tags, t].join(", "))}
                    >
                      {t}
                    </button>
                  </span>
                ))}
              </p>
            )}
          </div>
        </section>

        <details className="rounded-sm border border-line bg-cream p-4">
          <summary className="label !mb-0 cursor-pointer">seo (opcional)</summary>
          <div className="mt-3 space-y-3">
            <div>
              <label htmlFor="seoTitle" className="label">
                meta título <span className="normal-case">({post.seoTitle.length}/90)</span>
              </label>
              <input id="seoTitle" value={post.seoTitle} onChange={(e) => update("seoTitle", e.target.value)} maxLength={90} className="field !text-sm" placeholder={post.title} />
            </div>
            <div>
              <label htmlFor="seoDescription" className="label">
                meta descrição <span className="normal-case">({post.seoDescription.length}/200)</span>
              </label>
              <textarea
                id="seoDescription"
                value={post.seoDescription}
                onChange={(e) => update("seoDescription", e.target.value)}
                maxLength={200}
                rows={3}
                className="field !text-sm"
                placeholder={post.excerpt}
              />
            </div>
          </div>
        </details>

        <button type="button" className="btn-danger w-full" onClick={remove}>
          {post.id ? "excluir publicação" : "descartar"}
        </button>
      </aside>

      <MediaPicker
        open={coverPicker}
        onClose={() => setCoverPicker(false)}
        onSelect={(m) => {
          update("coverUrl", m.url);
          setCoverPicker(false);
        }}
      />
    </form>
  );
}
