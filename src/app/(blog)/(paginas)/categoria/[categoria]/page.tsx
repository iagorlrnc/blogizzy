import type { Metadata } from "next";
import { pageFrom, TaxonomyPage } from "@/components/blog/TaxonomyPage";
import { getTaxonomyName } from "@/lib/db/public";

export async function generateMetadata({ params }: PageProps<"/categoria/[categoria]">): Promise<Metadata> {
  const { categoria } = await params;
  const name = await getTaxonomyName("category", categoria);
  return { title: name ? `Categoria: ${name}` : "Não encontrado", alternates: { canonical: `/categoria/${categoria}` } };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/categoria/[categoria]">) {
  const [{ categoria }, sp] = await Promise.all([params, searchParams]);
  return <TaxonomyPage kind="category" slug={categoria} page={pageFrom(sp.page)} />;
}
