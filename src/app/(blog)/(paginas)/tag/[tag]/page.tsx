import type { Metadata } from "next";
import { pageFrom, TaxonomyPage } from "@/components/blog/TaxonomyPage";
import { getTaxonomyName } from "@/lib/db/public";

export async function generateMetadata({ params }: PageProps<"/tag/[tag]">): Promise<Metadata> {
  const { tag } = await params;
  const name = await getTaxonomyName("tag", tag);
  return { title: name ? `Marcador: ${name}` : "Não encontrado", alternates: { canonical: `/tag/${tag}` } };
}

export default async function TagPage({ params, searchParams }: PageProps<"/tag/[tag]">) {
  const [{ tag }, sp] = await Promise.all([params, searchParams]);
  return <TaxonomyPage kind="tag" slug={tag} page={pageFrom(sp.page)} />;
}
