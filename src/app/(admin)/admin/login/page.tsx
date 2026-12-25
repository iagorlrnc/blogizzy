import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { Ornament } from "@/components/blog/Ornament";
import { getCurrentUser } from "@/lib/auth/current-user";

export const metadata: Metadata = { title: "Entrar · painel", robots: { index: false } };

function safeNext(value: string | string[] | undefined) {
  const v = Array.isArray(value) ? value[0] : value;
  return v && v.startsWith("/admin") && !v.startsWith("//") ? v : "/admin";
}

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const next = safeNext((await searchParams).next);
  if (await getCurrentUser()) redirect(next);

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm rounded-sm border border-line bg-cream p-8 shadow-[0_1px_0_var(--color-line)]">
        <p className="text-center font-script text-4xl text-wine">painel</p>
        <Ornament className="my-4" />
        <h1 className="sr-only">Entrar no painel</h1>
        <LoginForm next={next} />
      </div>
    </main>
  );
}
