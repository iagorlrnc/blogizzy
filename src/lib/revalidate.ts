import { revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/db/public";

// Expira o cache imediatamente (sem stale-while-revalidate) ao salvar no painel.
export function revalidatePosts() {
  revalidateTag(CACHE_TAGS.posts, { expire: 0 });
}

export function revalidateSettings() {
  revalidateTag(CACHE_TAGS.settings, { expire: 0 });
}
