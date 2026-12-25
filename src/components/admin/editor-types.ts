import { EMPTY_DOC, type TiptapNode } from "@/lib/content/render";
import type { PostStatus } from "@/lib/db/schema";

export interface EditorPost {
  id: string | null;
  title: string;
  slug: string;
  excerpt: string;
  content: TiptapNode;
  coverUrl: string | null;
  status: PostStatus;
  scheduledAt: number | null;
  publishedAt: number | null;
  category: string;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
}

export const EMPTY_POST: EditorPost = {
  id: null,
  title: "",
  slug: "",
  excerpt: "",
  content: EMPTY_DOC,
  coverUrl: null,
  status: "draft",
  scheduledAt: null,
  publishedAt: null,
  category: "",
  tags: [],
  seoTitle: "",
  seoDescription: "",
};
