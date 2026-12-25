import type { PostStatus } from "@/lib/db/schema";

const STYLES: Record<PostStatus, { label: string; className: string }> = {
  draft: { label: "rascunho", className: "border-line bg-paper text-muted" },
  published: { label: "publicado", className: "border-wine/40 bg-blush text-wine" },
  scheduled: { label: "agendado", className: "border-berry/50 bg-cream text-wine border-dashed" },
};

export function StatusBadge({ status }: { status: PostStatus }) {
  const s = STYLES[status];
  return <span className={`inline-block rounded-sm border px-2 py-0.5 font-retro text-xs lowercase ${s.className}`}>{s.label}</span>;
}
