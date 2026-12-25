"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client/api";

export function PostRowActions({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function duplicate() {
    setBusy(true);
    try {
      const { post } = await api<{ post: { id: string } }>(`/api/admin/posts/${id}/duplicate`, { method: "POST" });
      router.push(`/admin/posts/${post.id}`);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Falha ao duplicar.");
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Excluir "${title}"? Não dá para desfazer.`)) return;
    setBusy(true);
    try {
      await api(`/api/admin/posts/${id}`, { method: "DELETE" });
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Falha ao excluir.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex gap-1">
      <Link href={`/admin/posts/${id}`} className="btn-ghost !px-2 !py-1 !text-xs" aria-label={`Editar ${title}`}>
        editar
      </Link>
      <button type="button" className="btn-ghost !px-2 !py-1 !text-xs" onClick={duplicate} disabled={busy} aria-label={`Duplicar ${title}`}>
        duplicar
      </button>
      <button type="button" className="btn-danger !px-2 !py-1 !text-xs" onClick={remove} disabled={busy} aria-label={`Excluir ${title}`}>
        excluir
      </button>
    </div>
  );
}
