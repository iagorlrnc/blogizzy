import type { Metadata } from "next";
import { Ornament } from "@/components/blog/Ornament";
import { renderContent } from "@/lib/content/render";
import { getSettings } from "@/lib/db/public";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { title: "Sobre", description: s.aboutText, alternates: { canonical: "/sobre" } };
}

export default async function AboutPage() {
  const s = await getSettings();
  const html = s.aboutPageJson ? renderContent(s.aboutPageJson) : "";

  return (
    <article className="fade-in">
      <h1 className="mb-8 text-center text-4xl">
        Sobre o <em>blog</em>
      </h1>
      {s.aboutPhotoUrl && (
        <div className="tape mx-auto mb-10 w-fit rotate-[1.5deg]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.aboutPhotoUrl} alt="" className="polaroid h-60 w-60 object-cover" />
        </div>
      )}
      {html ? (
        <div className="post-content" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <p className="post-content">{s.aboutText}</p>
      )}
      <Ornament kind="bow" className="mt-12" />
      <p className="mt-4 text-center font-script text-3xl text-wine">{s.authorName}</p>
    </article>
  );
}
