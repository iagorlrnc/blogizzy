"use client";

import { useEffect, useRef } from "react";
import type { Media } from "@/lib/db/schema";
import { MediaLibrary } from "./MediaLibrary";

interface Props {
  open: boolean;
  onClose: () => void;
  onSelect: (media: Media) => void;
}

/** Galeria do R2 num <dialog> nativo (foco preso e Esc para fechar). */
export function MediaPicker({ open, onClose, onSelect }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="media-picker-title"
      className="m-auto w-[min(92vw,860px)] rounded-sm border border-line bg-cream p-0 text-ink shadow-xl backdrop:bg-ink/30"
    >
      <div className="flex items-center justify-between border-b border-dotted border-rose px-5 py-3">
        <h2 id="media-picker-title" className="text-xl">
          Escolher imagem
        </h2>
        <button type="button" className="btn-ghost" onClick={onClose}>
          fechar
        </button>
      </div>
      <div className="max-h-[70vh] overflow-y-auto p-5">{open && <MediaLibrary onSelect={onSelect} />}</div>
    </dialog>
  );
}
