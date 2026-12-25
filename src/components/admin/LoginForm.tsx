"use client";

import { useState } from "react";
import { api } from "@/lib/client/api";

export function LoginForm({ next }: { next: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    setError(null);
    try {
      await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      // Navegação completa para o layout do painel ler o cookie novo.
      window.location.assign(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível entrar.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="email" className="label">
          e-mail
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className="field" />
      </div>
      <div>
        <label htmlFor="password" className="label">
          senha
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
      </div>
      {error && (
        <p role="alert" className="rounded-sm border border-wine/30 bg-blush/60 px-3 py-2 text-sm text-wine">
          {error}
        </p>
      )}
      <button type="submit" className="btn w-full" disabled={pending}>
        {pending ? "entrando…" : "entrar"}
      </button>
    </form>
  );
}
