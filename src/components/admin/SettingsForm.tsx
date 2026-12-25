"use client";

import { useState } from "react";
import { api, ClientApiError } from "@/lib/client/api";
import { EMPTY_DOC, type TiptapNode } from "@/lib/content/render";
import type { SiteSettings, SocialLink } from "@/lib/settings-defaults";
import { MediaPicker } from "./MediaPicker";
import { RichEditor } from "./RichEditor";

export function SettingsForm({ initial }: { initial: SiteSettings }) {
  const [values, setValues] = useState<SiteSettings>(initial);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [picker, setPicker] = useState(false);

  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setStatus("idle");
  };

  const setLink = (i: number, patch: Partial<SocialLink>) =>
    set("socialLinks", values.socialLinks.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    setError(null);
    try {
      await api("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify({ ...values, socialLinks: values.socialLinks.filter((l) => l.label.trim() && l.url.trim()) }),
      });
      setStatus("saved");
    } catch (err) {
      setStatus("error");
      const details = err instanceof ClientApiError && err.details ? Object.keys(err.details).join(", ") : "";
      setError((err instanceof Error ? err.message : "Falha ao salvar.") + (details ? ` (${details})` : ""));
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-2" noValidate>
      <fieldset className="space-y-4 rounded-sm border border-line bg-cream p-5">
        <legend className="px-1 font-display text-xl text-wine">O blog</legend>
        <div>
          <label htmlFor="siteTitle" className="label">nome do blog</label>
          <input id="siteTitle" value={values.siteTitle} onChange={(e) => set("siteTitle", e.target.value)} className="field" required />
        </div>
        <div>
          <label htmlFor="siteByline" className="label">assinatura (abaixo do nome do blog)</label>
          <input id="siteByline" value={values.siteByline} onChange={(e) => set("siteByline", e.target.value)} className="field" maxLength={80} placeholder="por Izzy" />
        </div>
        <div>
          <label htmlFor="siteSubtitle" className="label">subtítulo</label>
          <input id="siteSubtitle" value={values.siteSubtitle} onChange={(e) => set("siteSubtitle", e.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="authorName" className="label">autora (aparece em "postado por")</label>
          <input id="authorName" value={values.authorName} onChange={(e) => set("authorName", e.target.value)} className="field" required />
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-sm border border-line bg-cream p-5">
        <legend className="px-1 font-display text-xl text-wine">Sobre o blog (sidebar)</legend>
        <div className="flex items-start gap-4">
          {values.aboutPhotoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={values.aboutPhotoUrl} alt="Foto atual" className="polaroid h-24 w-24 object-cover" />
          ) : (
            <div className="grid h-24 w-24 place-items-center border border-dashed border-line font-retro text-xs text-muted">sem imagem</div>
          )}
          <div className="flex flex-col gap-2">
            <button type="button" className="btn-ghost" onClick={() => setPicker(true)}>escolher imagem</button>
            {values.aboutPhotoUrl && (
              <button type="button" className="btn-danger" onClick={() => set("aboutPhotoUrl", "")}>remover</button>
            )}
          </div>
        </div>
        <div>
          <label htmlFor="aboutText" className="label">texto curto</label>
          <textarea id="aboutText" rows={4} maxLength={600} value={values.aboutText} onChange={(e) => set("aboutText", e.target.value)} className="field" />
        </div>
      </fieldset>

      <fieldset className="space-y-3 rounded-sm border border-line bg-cream p-5 lg:col-span-2">
        <legend className="px-1 font-display text-xl text-wine">Redes sociais</legend>
        {values.socialLinks.length === 0 && <p className="retro">nenhum link ainda.</p>}
        {values.socialLinks.map((link, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2">
            <div className="w-40">
              <label htmlFor={`sl-label-${i}`} className="label">nome</label>
              <input id={`sl-label-${i}`} value={link.label} onChange={(e) => setLink(i, { label: e.target.value })} className="field !text-sm" placeholder="instagram" />
            </div>
            <div className="min-w-60 flex-1">
              <label htmlFor={`sl-url-${i}`} className="label">endereço</label>
              <input id={`sl-url-${i}`} type="url" value={link.url} onChange={(e) => setLink(i, { url: e.target.value })} className="field !text-sm" placeholder="https://" />
            </div>
            <button type="button" className="btn-danger" onClick={() => set("socialLinks", values.socialLinks.filter((_, j) => j !== i))} aria-label={`Remover ${link.label || "link"}`}>
              remover
            </button>
          </div>
        ))}
        {values.socialLinks.length < 10 && (
          <button type="button" className="btn-ghost" onClick={() => set("socialLinks", [...values.socialLinks, { label: "", url: "" }])}>
            + adicionar link
          </button>
        )}
      </fieldset>

      <fieldset className="space-y-3 lg:col-span-2">
        <legend className="mb-2 font-display text-xl text-wine">Página “sobre”</legend>
        <RichEditor
          label="Conteúdo da página sobre"
          initialContent={initial.aboutPageJson ?? EMPTY_DOC}
          onChange={(doc: TiptapNode) => set("aboutPageJson", doc)}
        />
      </fieldset>

      <div className="flex items-center gap-4 lg:col-span-2">
        <button type="submit" className="btn" disabled={status === "saving"}>
          {status === "saving" ? "salvando…" : "salvar configurações"}
        </button>
        <p role="status" aria-live="polite" className="retro">
          {status === "saved" && "salvo ♡"}
        </p>
        {error && <p role="alert" className="text-sm text-wine">{error}</p>}
      </div>

      <MediaPicker
        open={picker}
        onClose={() => setPicker(false)}
        onSelect={(m) => {
          set("aboutPhotoUrl", m.url);
          setPicker(false);
        }}
      />
    </form>
  );
}
