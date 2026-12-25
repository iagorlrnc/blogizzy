"use client";

export class ClientApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: Record<string, string[] | undefined>,
  ) {
    super(message);
  }
}

/** fetch para as rotas /api/admin com tratamento do formato de erro padrão. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isForm = init.body instanceof FormData;
  const res = await fetch(path, {
    ...init,
    headers: isForm ? init.headers : { "content-type": "application/json", ...init.headers },
    credentials: "same-origin",
  });
  if (res.status === 401 && path.startsWith("/api/admin")) {
    window.location.href = `/admin/login?next=${encodeURIComponent(window.location.pathname)}`;
  }
  const data = (await res.json().catch(() => ({}))) as { error?: { message?: string; details?: Record<string, string[]> } };
  if (!res.ok) {
    throw new ClientApiError(data.error?.message ?? "Algo deu errado.", res.status, data.error?.details);
  }
  return data as T;
}
