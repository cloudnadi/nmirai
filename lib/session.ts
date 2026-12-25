import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'nmirai_admin';
export const SESSION_SECONDS = 7 * 24 * 60 * 60;

export type AdminConfig = { password: string; secret: string };

/** Null unless both values are set and long enough, which keeps admin shut rather than weakly protected. */
export function adminConfig(env: Record<string, string | undefined> = process.env): AdminConfig | null {
  const password = env.ADMIN_PASSWORD ?? '';
  const secret = env.SESSION_SECRET ?? '';
  return password.length >= 12 && secret.length >= 32 ? { password, secret } : null;
}

const digest = (value: string) => createHash('sha256').update(value).digest();
const equal = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

// The password is part of the key, so changing it signs everyone out.
const sign = (expires: string, { password, secret }: AdminConfig) =>
  createHmac('sha256', `${secret}\n${password}`).update(expires).digest('base64url');

export const passwordMatches = (given: string, config: AdminConfig) => equal(given, config.password);

export function createToken(config: AdminConfig, now = Date.now()) {
  const expires = String(Math.floor(now / 1000) + SESSION_SECONDS);
  return `${expires}.${sign(expires, config)}`;
}

export function tokenIsValid(token: string | undefined, config: AdminConfig, now = Date.now()) {
  const [expires, signature] = token?.split('.') ?? [];
  if (!expires || !signature || !equal(signature, sign(expires, config))) return false;
  return Number(expires) * 1000 > now;
}
