"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client/api";
import type { Media } from "@/lib/db/schema";
import { formatBytes, formatShortDate } from "@/lib/format";

interface Props {
  /** Quando presente, a galeria funciona como seletor. */
  onSelect?: (media: Media) => void;
}

export function MediaLibrary({ onSelect }: Props) {
  const [items, setItems] = useState<Media[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const data = await api<{ media: Media[] }>("/api/admin/media");
      setItems(data.media);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao carregar.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    setError(null);
    try {
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append("file", file);
        await api<{ media: Media }>("/api/admin/media", { method: "POST", body: form });
      }
      setMessage(files.length > 1 ? "Imagens enviadas." : "Imagem enviada.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha no envio.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function copy(m: Media) {
    const url = new URL(m.url, window.location.origin).href;
    await navigator.clipboard.writeText(url);
    setMessage("URL copiada ♡");
  }

  async function remove(m: Media) {
    if (!window.confirm(`Excluir "${m.filename}"? Posts que usam essa imagem vão ficar sem ela.`)) return;
    try {
      await api(`/api/admin/media/${m.id}`, { method: "DELETE" });
      setItems((list) => list?.filter((x) => x.id !== m.id) ?? null);
      setMessage("Imagem excluída.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao excluir.");
    }
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <label className="btn cursor-pointer">
          {uploading ? "enviando…" : "+ enviar imagens"}
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            multiple
            className="sr-only"
            disabled={uploading}
            onChange={(e) => upload(e.target.files)}
          />
        </label>
        <span className="retro">jpg, png, webp, gif ou avif · até 8 mb</span>
      </div>

      <p role="status" aria-live="polite" className="retro mb-3 min-h-5 !text-wine">
        {message}
      </p>
      {error && (
        <p role="alert" className="mb-4 rounded-sm border border-wine/40 bg-blush/50 px-3 py-2 text-sm text-wine">
          {error}
        </p>
      )}

      {items === null ? (
        <p className="retro">carregando…</p>
      ) : items.length === 0 ? (
        <p className="retro">nenhuma imagem ainda.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {items.map((m) => (
            <li key={m.id} className="group flex flex-col border border-line bg-white/70 p-2">
              {onSelect ? (
                <button
                  type="button"
                  onClick={() => onSelect(m)}
                  className="aspect-square overflow-hidden bg-paper"
                  aria-label={`Usar ${m.filename}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt="" className="h-full w-full object-cover transition-opacity group-hover:opacity-80" />
                </button>
              ) : (
                <div className="aspect-square overflow-hidden bg-paper">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt={m.filename} className="h-full w-full object-cover" loading="lazy" />
                </div>
              )}
              <p className="mt-2 truncate text-xs" title={m.filename}>
                {m.filename}
              </p>
              <p className="retro !text-[11px]">
                {formatBytes(m.size)} · {formatShortDate(new Date(m.createdAt))}
              </p>
              {!onSelect && (
                <div className="mt-2 flex gap-1">
                  <button type="button" className="btn-ghost flex-1 !px-2 !py-1 !text-xs" onClick={() => copy(m)}>
                    copiar url
                  </button>
                  <button type="button" className="btn-danger !px-2 !py-1 !text-xs" onClick={() => remove(m)} aria-label={`Excluir ${m.filename}`}>
                    excluir
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
