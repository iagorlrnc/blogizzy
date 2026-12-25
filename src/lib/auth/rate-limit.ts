// Rate limit do login em KV: janelas fixas de 15 minutos, contadas por IP e
// por e-mail. O KV é eventualmente consistente, então o limite é aproximado,
// o que é suficiente para frear força bruta.

const WINDOW_SECONDS = 15 * 60;
const MAX_PER_IP = 10;
const MAX_PER_EMAIL = 5;

interface Counter {
  count: number;
  resetAt: number;
}

async function read(kv: KVNamespace, key: string): Promise<Counter | null> {
  const value = await kv.get<Counter>(key, "json");
  if (!value || value.resetAt <= Date.now()) return null;
  return value;
}

export async function isRateLimited(kv: KVNamespace, ip: string, email: string) {
  const [byIp, byEmail] = await Promise.all([
    read(kv, `login:ip:${ip}`),
    read(kv, `login:email:${email}`),
  ]);
  const limited = (byIp?.count ?? 0) >= MAX_PER_IP || (byEmail?.count ?? 0) >= MAX_PER_EMAIL;
  const resetAt = Math.max(byIp?.resetAt ?? 0, byEmail?.resetAt ?? 0);
  return { limited, retryAfter: limited ? Math.ceil((resetAt - Date.now()) / 1000) : 0 };
}

async function bump(kv: KVNamespace, key: string) {
  const current = await read(kv, key);
  const next: Counter = current
    ? { count: current.count + 1, resetAt: current.resetAt }
    : { count: 1, resetAt: Date.now() + WINDOW_SECONDS * 1000 };
  const ttl = Math.max(60, Math.ceil((next.resetAt - Date.now()) / 1000));
  await kv.put(key, JSON.stringify(next), { expirationTtl: ttl });
}

export async function registerFailure(kv: KVNamespace, ip: string, email: string) {
  await Promise.all([bump(kv, `login:ip:${ip}`), bump(kv, `login:email:${email}`)]);
}

export async function clearFailures(kv: KVNamespace, email: string) {
  await kv.delete(`login:email:${email}`);
}
