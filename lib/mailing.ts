import 'server-only';
import { setTimeout as sleep } from 'node:timers/promises';
import { query } from './db.ts';
import { emailConfig, linkOrigin, renderEmail, sendGroup, type Kind } from './email.ts';
import type { EmailInput } from './validation.ts';

export type Email = EmailInput & {
  id: number;
  state: 'draft' | 'sending' | 'sent';
  problem: string;
  busy: boolean;
  created_at: Date;
  sent_at: Date | null;
  sent: number;
  waiting: number;
  failed: number;
};

// Small, so a free Resend plan's 100 a day is used up group by group rather than refused outright.
const GROUP = 25;
const SEND_FOR_MS = 40_000;

const SELECT = `
  SELECT e.*, coalesce(e.claimed_until > now(), false) AS busy, r.sent, r.waiting, r.failed
  FROM emails e CROSS JOIN LATERAL (
    SELECT count(*) FILTER (WHERE state = 'sent')::int AS sent,
           count(*) FILTER (WHERE state = 'waiting')::int AS waiting,
           count(*) FILTER (WHERE state = 'failed')::int AS failed
    FROM email_recipients WHERE email_id = e.id
  ) r`;

export const listEmails = () => query<Email>(`${SELECT} ORDER BY e.id DESC LIMIT 100`);

export async function getEmail(id: number) {
  const [row] = await query<Email>(`${SELECT} WHERE e.id = $1`, [id]);
  return row ?? null;
}

export const listFailed = (id: number) =>
  query<{ name: string; address: string; problem: string }>(
    `SELECT name, address, problem FROM email_recipients WHERE email_id = $1 AND state = 'failed' ORDER BY name`,
    [id],
  );

/** One row per address, however many courses that person registered for. Takes kind, level and status. */
const AUDIENCE = `
  SELECT DISTINCT ON (lower(r.email)) r.id, r.name, lower(r.email) AS address
  FROM registrations r
  WHERE ($2 = '' OR r.level = $2)
    AND (r.status = $3 OR ($3 = '' AND r.status <> 'closed'))
    AND ($1 = 'notice' OR EXISTS (
      SELECT 1 FROM registrations o WHERE lower(o.email) = lower(r.email) AND o.offers_ok))
    AND NOT EXISTS (
      SELECT 1 FROM unsubscribes u WHERE u.address = lower(r.email) AND (u.everything OR $1 = 'offer'))
  ORDER BY lower(r.email), r.id DESC`;

export async function countAudience({ kind, level, status }: Pick<Email, 'kind' | 'level' | 'status'>) {
  const [row] = await query<{ count: number }>(`SELECT count(*)::int AS count FROM (${AUDIENCE}) a`, [kind, level, status]);
  return row?.count ?? 0;
}

/** Starts a draft, or carries on with a send that stopped early. */
export async function deliver(id: number) {
  const config = emailConfig();
  if (!config) return;
  const [email] = await query<Email>(
    `UPDATE emails SET state = 'sending', problem = '', claimed_until = now() + interval '2 minutes'
     WHERE id = $1 AND state <> 'sent' AND (claimed_until IS NULL OR claimed_until < now()) RETURNING *`,
    [id],
  );
  if (!email) return;

  let problem = '';
  try {
    await query(
      `INSERT INTO email_recipients (email_id, registration_id, batch, name, address)
       SELECT $4, a.id, (row_number() OVER (ORDER BY a.id) - 1) / $5, a.name, a.address FROM (${AUDIENCE}) a
       WHERE NOT EXISTS (SELECT 1 FROM email_recipients WHERE email_id = $4)`,
      [email.kind, email.level, email.status, id, GROUP],
    );
    problem = await sendWaiting(email, config);
  } catch (error) {
    console.error('Sending an email failed', error);
    problem = 'Something went wrong part way. Continue to send the rest.';
  }
  await query(
    `UPDATE emails SET problem = $2, claimed_until = NULL,
       state = CASE WHEN left_over THEN 'sending' ELSE 'sent' END,
       sent_at = CASE WHEN left_over THEN NULL ELSE now() END
     FROM (SELECT $2 <> '' OR EXISTS (
       SELECT 1 FROM email_recipients WHERE email_id = $1 AND state = 'waiting') AS left_over) l
     WHERE id = $1`,
    [id, problem],
  );
}

async function sendWaiting(email: Email, config: NonNullable<ReturnType<typeof emailConfig>>) {
  const stopAt = Date.now() + SEND_FOR_MS;
  for (;;) {
    const people = await query<{ token: string; name: string; address: string; batch: number }>(
      `SELECT token, name, address, batch FROM email_recipients
       WHERE email_id = $1 AND state = 'waiting' AND batch = (
         SELECT min(batch) FROM email_recipients WHERE email_id = $1 AND state = 'waiting')
       ORDER BY token`,
      [email.id],
    );
    const [first] = people;
    if (!first) return '';
    if (Date.now() > stopAt) return 'This is a long list, so it stopped for a moment. Continue to send the rest.';
    const result = await sendGroup(
      config,
      `nmirai-email-${email.id}-${first.batch}`,
      people.map(({ token, name, address }) => {
        const stopUrl = `${linkOrigin()}/unsubscribe/${token}`;
        return { to: address, ...renderEmail(email, name, stopUrl), stopUrl: `${linkOrigin()}/api/unsubscribe/${token}` };
      }),
    );
    if (!result.ok) return result.problem;
    await query(
      `UPDATE email_recipients r SET state = CASE WHEN p.problem = '' THEN 'sent' ELSE 'failed' END, problem = p.problem
       FROM unnest($1::uuid[], $2::text[]) AS p (token, problem) WHERE r.token = p.token`,
      [people.map((p) => p.token), people.map((_, i) => result.rejected.get(i) ?? '')],
    );
    await sleep(250); // Resend allows 10 requests a second.
  }
}

const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;

export async function findRecipient(token: string) {
  if (!UUID.test(token)) return null;
  const [row] = await query<{ address: string; kind: Kind }>(
    'SELECT r.address, e.kind FROM email_recipients r JOIN emails e ON e.id = r.email_id WHERE r.token = $1',
    [token],
  );
  return row ?? null;
}

/** From a promotion this stops promotions. From a notice it stops everything. */
export async function unsubscribe(token: string) {
  const person = await findRecipient(token);
  if (!person) return false;
  await query(
    `INSERT INTO unsubscribes (address, everything) VALUES ($1, $2)
     ON CONFLICT (address) DO UPDATE SET everything = unsubscribes.everything OR excluded.everything`,
    [person.address, person.kind === 'notice'],
  );
  return true;
}

export async function getUnsubscribe(email: string) {
  const [row] = await query<{ everything: boolean }>('SELECT everything FROM unsubscribes WHERE address = lower($1)', [email]);
  return row ?? null;
}
