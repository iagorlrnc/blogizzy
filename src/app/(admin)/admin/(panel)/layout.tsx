import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { requireUser } from "@/lib/auth/current-user";

export const metadata: Metadata = {
  title: { default: "Painel", template: "%s · painel" },
  robots: { index: false, follow: false },
};

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-dvh">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-cream focus:px-3 focus:py-2">
        pular para o conteúdo
      </a>
      <header className="border-b border-dotted border-rose bg-cream/80">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
          <Link href="/admin" className="font-script text-3xl leading-none text-wine">
            painel
          </Link>
          <AdminNav />
          <div className="ml-auto flex items-center gap-4">
            <Link href="/" className="retro hover:!text-wine" target="_blank">
              ver blog ↗
            </Link>
            <span className="retro hidden sm:inline">{user.name}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main id="conteudo" className="mx-auto max-w-6xl px-4 py-8">
        {children}
      </main>
    </div>
  );
}
