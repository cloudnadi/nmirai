import 'server-only';
import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import { query } from './db.ts';

/** Counts one attempt from this visitor. False once they pass `limit` within the window. */
export async function withinLimit(action: string, limit: number, minutes: number) {
  const h = await headers();
  const ip = h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  // Hashed, so the table holds no plain addresses.
  const key = `${action}:${createHash('sha256').update(`${process.env.SESSION_SECRET ?? ''}${ip}`).digest('hex')}`;
  const [row] = await query<{ count: number }>(
    `INSERT INTO rate_limits (key, count, expires_at)
     VALUES ($1, 1, now() + make_interval(mins => $2))
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN rate_limits.expires_at < now() THEN 1 ELSE rate_limits.count + 1 END,
       expires_at = CASE WHEN rate_limits.expires_at < now() THEN excluded.expires_at ELSE rate_limits.expires_at END
     RETURNING count`,
    [key, minutes],
  );
  if (row?.count === 1) await query('DELETE FROM rate_limits WHERE expires_at < now()');
  return (row?.count ?? 1) <= limit;
}
