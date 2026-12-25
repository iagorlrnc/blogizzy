"use client";

import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useState } from "react";
import type { TiptapNode } from "@/lib/content/render";
import { MediaPicker } from "./MediaPicker";

interface Props {
  initialContent: TiptapNode;
  onChange: (doc: TiptapNode) => void;
  label?: string;
}

export function RichEditor({ initialContent, onChange, label = "Conteúdo" }: Props) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Image.configure({ HTMLAttributes: { loading: "lazy" } }),
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        class: "tiptap post-content min-h-[360px] px-5 py-4",
        "aria-label": label,
        "aria-multiline": "true",
        role: "textbox",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as TiptapNode),
  });

  return (
    <div className="rounded-sm border border-line bg-cream">
      {editor ? <Toolbar editor={editor} /> : <div className="h-11 border-b border-line" />}
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      quote: e.isActive("blockquote"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      link: e.isActive("link"),
      left: e.isActive({ textAlign: "left" }),
      center: e.isActive({ textAlign: "center" }),
      right: e.isActive({ textAlign: "right" }),
      justify: e.isActive({ textAlign: "justify" }),
    }),
  });

  const chain = () => editor.chain().focus();

  function setLink() {
    const previous = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Endereço do link (deixe vazio para remover):", previous ?? "https://");
    if (url === null) return;
    if (url.trim() === "" || url === "https://") {
      chain().extendMarkRange("link").unsetLink().run();
      return;
    }
    chain().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }

  const buttons: { label: string; icon: React.ReactNode; active?: boolean; run: () => void }[][] = [
    [
      { label: "Negrito", icon: <b>B</b>, active: state.bold, run: () => chain().toggleBold().run() },
      { label: "Itálico", icon: <i className="font-display">I</i>, active: state.italic, run: () => chain().toggleItalic().run() },
      { label: "Sublinhado", icon: <u>U</u>, active: state.underline, run: () => chain().toggleUnderline().run() },
    ],
    [
      { label: "Título", icon: "H2", active: state.h2, run: () => chain().toggleHeading({ level: 2 }).run() },
      { label: "Subtítulo", icon: "H3", active: state.h3, run: () => chain().toggleHeading({ level: 3 }).run() },
      { label: "Citação", icon: "❝", active: state.quote, run: () => chain().toggleBlockquote().run() },
    ],
    [
      { label: "Lista", icon: "•", active: state.bullet, run: () => chain().toggleBulletList().run() },
      { label: "Lista numerada", icon: "1.", active: state.ordered, run: () => chain().toggleOrderedList().run() },
    ],
    [
      { label: "Link", icon: "🔗", active: state.link, run: setLink },
      { label: "Imagem", icon: "🖼", run: () => setPickerOpen(true) },
      { label: "Divisória", icon: "♡", run: () => chain().setHorizontalRule().run() },
    ],
    [
      { label: "Alinhar à esquerda", icon: "⇤", active: state.left, run: () => chain().setTextAlign("left").run() },
      { label: "Centralizar", icon: "↔", active: state.center, run: () => chain().setTextAlign("center").run() },
      { label: "Alinhar à direita", icon: "⇥", active: state.right, run: () => chain().setTextAlign("right").run() },
      { label: "Justificar", icon: "☰", active: state.justify, run: () => chain().setTextAlign("justify").run() },
    ],
  ];

  return (
    <>
      <div
        role="toolbar"
        aria-label="Formatação"
        className="sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b border-line bg-cream/95 px-2 py-1.5 backdrop-blur"
      >
        {buttons.map((group, gi) => (
          <div key={gi} className="flex items-center gap-0.5 border-r border-dotted border-line pr-1 last:border-0">
            {group.map((b) => (
              <button
                key={b.label}
                type="button"
                title={b.label}
                aria-label={b.label}
                aria-pressed={b.active ?? undefined}
                onClick={b.run}
                className={`grid h-8 min-w-8 place-items-center rounded-sm px-1.5 font-retro text-sm transition-colors ${
                  b.active ? "bg-blush text-wine" : "text-ink hover:bg-blush/60"
                }`}
              >
                {b.icon}
              </button>
            ))}
          </div>
        ))}
        <div className="ml-auto flex gap-0.5">
          <button type="button" className="btn-ghost !px-2 !py-1" onClick={() => chain().undo().run()} aria-label="Desfazer">
            ↶
          </button>
          <button type="button" className="btn-ghost !px-2 !py-1" onClick={() => chain().redo().run()} aria-label="Refazer">
            ↷
          </button>
        </div>
      </div>
      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(m) => {
          const alt = window.prompt("Descrição da imagem (texto alternativo):", "") ?? "";
          chain().setImage({ src: m.url, alt }).run();
          setPickerOpen(false);
        }}
      />
    </>
  );
}
