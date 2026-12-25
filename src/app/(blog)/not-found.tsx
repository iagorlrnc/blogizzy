import Link from "next/link";

export default function NotFound() {
  return (
    <div className="w-full bg-cream px-5 py-24 text-center">
      <p className="font-script text-5xl text-berry">ops…</p>
      <h1 className="mt-2 text-3xl">Página não encontrada</h1>
      <p className="retro mt-4">
        <Link href="/" className="link">
          ← voltar para o início
        </Link>
      </p>
    </div>
  );
}
