import { and, eq, gt, lt } from "drizzle-orm";
import type { Database } from "@/lib/db/client";
import { sessions, users, type User } from "@/lib/db/schema";
import { randomToken, sha256Hex } from "./password";

export { SESSION_COOKIE } from "./constants";
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 dias

export type SessionUser = Pick<User, "id" | "name" | "email">;

/** Cria a sessão e devolve o token puro (vai só para o cookie). */
export async function createSession(db: Database, userId: string) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.insert(sessions).values({ id: await sha256Hex(token), userId, expiresAt });
  // Limpeza oportunista de sessões vencidas.
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  return { token, expiresAt };
}

export async function validateSession(
  db: Database,
  token: string | undefined,
): Promise<SessionUser | null> {
  if (!token || token.length !== 64) return null;
  const row = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, await sha256Hex(token)), gt(sessions.expiresAt, new Date())))
    .get();
  return row ?? null;
}

export async function deleteSession(db: Database, token: string | undefined) {
  if (!token) return;
  await db.delete(sessions).where(eq(sessions.id, await sha256Hex(token)));
}

export function sessionCookieOptions(secure: boolean, expires?: Date) {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
    ...(expires ? { expires } : { maxAge: 0 }),
  };
}
