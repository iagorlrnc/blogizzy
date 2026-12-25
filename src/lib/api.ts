import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/client";
import { SESSION_COOKIE, validateSession, type SessionUser } from "@/lib/auth/session";

/** Formato único de erro: { error: { code, message, details? } } */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export function errorResponse(err: unknown) {
  if (err instanceof ApiError) {
    return NextResponse.json(
      { error: { code: err.code, message: err.message, details: err.details } },
      { status: err.status },
    );
  }
  if (err instanceof z.ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "validation_error",
          message: "Dados inválidos.",
          details: z.flattenError(err).fieldErrors,
        },
      },
      { status: 422 },
    );
  }
  console.error(err);
  return NextResponse.json(
    { error: { code: "internal_error", message: "Erro inesperado." } },
    { status: 500 },
  );
}

/** Envolve um handler para padronizar respostas de erro. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (err) {
      return errorResponse(err);
    }
  };
}

export async function readJson<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, "invalid_json", "Corpo da requisição não é um JSON válido.");
  }
  return schema.parse(body);
}

function readCookie(request: Request, name: string) {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === name) return decodeURIComponent(part.slice(i + 1));
  }
  return undefined;
}

/**
 * Exige sessão válida. Em métodos que alteram dados, também confere o
 * cabeçalho Origin (defesa extra contra CSRF, além do cookie sameSite=lax).
 */
export async function requireAdmin(request: Request): Promise<SessionUser> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin) {
      throw new ApiError(403, "forbidden", "Origem não permitida.");
    }
  }
  const user = await validateSession(getDb(), readCookie(request, SESSION_COOKIE));
  if (!user) throw new ApiError(401, "unauthorized", "Faça login para continuar.");
  return user;
}
