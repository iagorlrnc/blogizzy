/** Páginas de leitura: fundo de ponta a ponta, texto numa coluna confortável. */
export default function PagesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full bg-cream">
      <div className="mx-auto max-w-3xl px-5 py-14 md:py-20">{children}</div>
    </div>
  );
}
