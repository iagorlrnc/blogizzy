/**
 * Converte o JSON do Tiptap em HTML seguro.
 *
 * A sanitização é feita por construção: só nós e marcas conhecidos viram
 * HTML, todo texto é escapado e URLs passam por uma whitelist de protocolos.
 * Qualquer coisa fora da lista é descartada (o texto dos filhos é mantido).
 * Funciona no Worker, no navegador (pré-visualização) e no Node (seed), sem
 * dependências de DOM.
 */

export interface TiptapMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface TiptapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  marks?: TiptapMark[];
  text?: string;
}

const ALIGNMENTS = new Set(["left", "center", "right", "justify"]);

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Aceita http(s), mailto, tel, âncoras e caminhos relativos. */
export function safeUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const url = raw.trim();
  if (!url) return null;
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  if (url.startsWith("#")) return url;
  try {
    const parsed = new URL(url);
    if (["http:", "https:", "mailto:", "tel:"].includes(parsed.protocol)) return parsed.href;
  } catch {
    return null;
  }
  return null;
}

function alignStyle(attrs: TiptapNode["attrs"]): string {
  const align = attrs?.textAlign;
  if (typeof align === "string" && ALIGNMENTS.has(align) && align !== "left") {
    return ` style="text-align:${align}"`;
  }
  return "";
}

function renderMarks(text: string, marks: TiptapMark[] | undefined): string {
  let out = escapeHtml(text);
  if (!marks) return out;
  for (const mark of marks) {
    switch (mark.type) {
      case "bold":
        out = `<strong>${out}</strong>`;
        break;
      case "italic":
        out = `<em>${out}</em>`;
        break;
      case "underline":
        out = `<u>${out}</u>`;
        break;
      case "strike":
        out = `<s>${out}</s>`;
        break;
      case "code":
        out = `<code>${out}</code>`;
        break;
      case "link": {
        const href = safeUrl(mark.attrs?.href);
        if (!href) break;
        const external = /^https?:/.test(href);
        out = `<a href="${escapeHtml(href)}"${
          external ? ' target="_blank" rel="noopener noreferrer nofollow"' : ""
        }>${out}</a>`;
        break;
      }
      default:
        break;
    }
  }
  return out;
}

function renderChildren(node: TiptapNode): string {
  return (node.content ?? []).map(renderNode).join("");
}

function renderNode(node: TiptapNode): string {
  switch (node.type) {
    case "doc":
      return renderChildren(node);
    case "text":
      return renderMarks(node.text ?? "", node.marks);
    case "paragraph":
      return `<p${alignStyle(node.attrs)}>${renderChildren(node)}</p>`;
    case "heading": {
      const raw = Number(node.attrs?.level);
      const level = raw >= 2 && raw <= 4 ? raw : 2;
      return `<h${level}${alignStyle(node.attrs)}>${renderChildren(node)}</h${level}>`;
    }
    case "blockquote":
      return `<blockquote>${renderChildren(node)}</blockquote>`;
    case "bulletList":
      return `<ul>${renderChildren(node)}</ul>`;
    case "orderedList": {
      const start = Number(node.attrs?.start);
      const startAttr = Number.isInteger(start) && start > 1 ? ` start="${start}"` : "";
      return `<ol${startAttr}>${renderChildren(node)}</ol>`;
    }
    case "listItem":
      return `<li>${renderChildren(node)}</li>`;
    case "codeBlock":
      return `<pre><code>${renderChildren(node)}</code></pre>`;
    case "horizontalRule":
      return `<hr />`;
    case "hardBreak":
      return `<br />`;
    case "image": {
      const src = safeUrl(node.attrs?.src);
      if (!src) return "";
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
      const title = typeof node.attrs?.title === "string" ? node.attrs.title : "";
      const caption = title ? `<figcaption>${escapeHtml(title)}</figcaption>` : "";
      return `<figure><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" />${caption}</figure>`;
    }
    default:
      // Nó desconhecido: mantém apenas o conteúdo dos filhos.
      return renderChildren(node);
  }
}

export function isTiptapDoc(value: unknown): value is TiptapNode {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as TiptapNode).type === "doc"
  );
}

export function renderContent(doc: unknown): string {
  if (!isTiptapDoc(doc)) return "";
  return renderNode(doc);
}

/** Texto puro do documento (para busca e resumo automático). */
export function plainText(doc: unknown): string {
  if (!isTiptapDoc(doc)) return "";
  const parts: string[] = [];
  const walk = (node: TiptapNode) => {
    if (node.type === "text" && node.text) parts.push(node.text);
    node.content?.forEach(walk);
    if (["paragraph", "heading", "listItem", "blockquote"].includes(node.type)) parts.push(" ");
  };
  walk(doc);
  return parts.join("").replace(/\s+/g, " ").trim();
}

export const EMPTY_DOC: TiptapNode = { type: "doc", content: [{ type: "paragraph" }] };

/** Corta o texto numa palavra inteira e acrescenta "…". */
export function truncateWords(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:!?—-]+$/, "") + "…";
}
