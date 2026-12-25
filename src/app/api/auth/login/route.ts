import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, handler, readJson } from "@/lib/api";
import { verifyPassword } from "@/lib/auth/password";
import { clearFailures, isRateLimited, registerFailure } from "@/lib/auth/rate-limit";
import { createSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/session";
import { getDb, getEnv } from "@/lib/db/client";
import { users } from "@/lib/db/schema";

const LoginSchema = z.object({
  email: z.email("Informe um e-mail válido.").transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Informe a senha.").max(256),
});

// Hash fictício para gastar o mesmo tempo quando o e-mail não existe.
const DUMMY_HASH = "pbkdf2$100000$00000000000000000000000000000000$" + "0".repeat(64);

export const POST = handler(async (request: Request) => {
  const { email, password } = await readJson(request, LoginSchema);
  const env = getEnv();
  const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for") ?? "local";

  const limit = await isRateLimited(env.RATE_LIMIT, ip, email);
  if (limit.limited) {
    throw new ApiError(429, "rate_limited", `Muitas tentativas. Tente de novo em ${Math.ceil(limit.retryAfter / 60)} min.`);
  }

  const db = getDb();
  const user = await db.select().from(users).where(eq(users.email, email)).get();
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    await registerFailure(env.RATE_LIMIT, ip, email);
    throw new ApiError(401, "invalid_credentials", "E-mail ou senha incorretos.");
  }

  await clearFailures(env.RATE_LIMIT, email);
  const { token, expiresAt } = await createSession(db, user.id);
  const res = NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
  const secure = new URL(request.url).protocol === "https:";
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(secure, expiresAt));
  return res;
});
