import { SITE_URL, WHATSAPP_NUMBER, WHATSAPP_URL } from './site.ts';

export const KINDS = {
  notice: 'Class or exam notice',
  offer: 'Promotion',
} as const;
export type Kind = keyof typeof KINDS;
export const isKind = (value: unknown): value is Kind => typeof value === 'string' && Object.hasOwn(KINDS, value);

type Env = Record<string, string | undefined>;
export type EmailConfig = { key: string; from: string; replyTo?: string; api: string };

/** Null until the provider is set up, which keeps every send button away. */
export function emailConfig(env: Env = process.env): EmailConfig | null {
  const key = env.RESEND_API_KEY;
  const from = env.EMAIL_FROM;
  if (!key || !from?.includes('@')) return null;
  return {
    key,
    from,
    ...(env.EMAIL_REPLY_TO && { replyTo: env.EMAIL_REPLY_TO }),
    api: env.RESEND_BASE_URL ?? 'https://api.resend.com',
  };
}

/** Where unsubscribe links point. On Vercel this follows the site to its own domain. */
export const linkOrigin = (env: Env = process.env) =>
  env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : SITE_URL;

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const linkStyle = 'color:#c8102e;font-weight:bold';

/** Escapes the text and makes its web addresses clickable, leaving out a full stop or comma that follows one. */
const toHtml = (text: string) =>
  text
    .split(/(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]])/)
    .map((part, i) => (i % 2 ? `<a href="${escape(part)}" style="${linkStyle}">${escape(part)}</a>` : escape(part)))
    .join('')
    .replaceAll('\n', '<br>');

const REASON: Record<Kind, string> = {
  notice: 'You’re getting this because you registered for a class with NMirai.',
  offer: 'You’re getting this because you asked to hear about new batches and offers from NMirai.',
};
const STOP: Record<Kind, string> = { notice: 'Stop all emails from NMirai', offer: 'Stop these emails' };

type Message = { kind: Kind; subject: string; body: string };

/** Fills in one person's email. `{name}` becomes their name. */
export function renderEmail({ kind, subject, body }: Message, name: string, stopUrl: string) {
  // A function, because a "$" in a name would otherwise be read as a pattern.
  const fill = (text: string) => text.replaceAll('{name}', () => name);
  const text = fill(body);
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 18px">${toHtml(p)}</p>`)
    .join('');
  return {
    subject: fill(subject),
    text: `${text}\n\n--\nNMirai\n${REASON[kind]}\nWhatsApp: ${WHATSAPP_NUMBER}\n${STOP[kind]}: ${stopUrl}\n`,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:24px 12px;background:#edf1fa;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#0f1c45">
<div style="max-width:600px;margin:0 auto;background:#ffffff">
<div style="padding:18px 28px;background:#0f1c45;color:#ffffff;font-size:22px;font-weight:bold;border-bottom:6px solid #c8102e">NMirai</div>
<div style="padding:28px 28px 10px;overflow-wrap:anywhere">${paragraphs}</div>
<div style="padding:18px 28px;border-top:1px solid #d5dcec;font-size:13px;color:#4b587c">
<p style="margin:0 0 6px">${REASON[kind]}</p>
<p style="margin:0"><a href="${WHATSAPP_URL}" style="color:#4b587c">WhatsApp ${WHATSAPP_NUMBER}</a> &nbsp; <a href="${escape(stopUrl)}" style="color:#4b587c">${STOP[kind]}</a></p>
</div></div></body></html>`,
  };
}

export type Outgoing = { to: string; subject: string; text: string; html: string; stopUrl?: string };
export type SendResult = { ok: true; rejected: Map<number, string> } | { ok: false; problem: string };

const PROBLEMS: Record<string, string> = {
  daily_quota_exceeded: 'Resend’s daily limit is used up. It resets at midnight UTC, so continue tomorrow.',
  monthly_quota_exceeded: 'Resend’s monthly limit is used up. Upgrade the Resend plan, or continue next month.',
  rate_limit_exceeded: 'Resend asked us to slow down. Continue in a minute.',
  concurrent_idempotent_requests: 'Resend is still working on the last group. Continue in a minute.',
};

/**
 * Sends one group through Resend. The same `key` within 24 hours never sends twice, so repeating a call
 * whose answer was lost is safe.
 */
export async function sendGroup(config: EmailConfig, key: string, messages: Outgoing[]): Promise<SendResult> {
  try {
    const response = await fetch(`${config.api}/emails/batch`, {
      method: 'POST',
      signal: AbortSignal.timeout(15_000),
      headers: {
        Authorization: `Bearer ${config.key}`,
        'Content-Type': 'application/json',
        'User-Agent': 'nmirai-website',
        'Idempotency-Key': key,
        // One bad address shouldn't stop the rest of the group.
        'x-batch-validation': 'permissive',
      },
      body: JSON.stringify(
        messages.map(({ to, subject, text, html, stopUrl }) => ({
          from: config.from,
          to: [to],
          subject,
          text,
          html,
          ...(config.replyTo && { reply_to: config.replyTo }),
          ...(stopUrl && {
            headers: { 'List-Unsubscribe': `<${stopUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
          }),
        })),
      ),
    });
    const answer = await response.json().catch(() => null);
    if (!response.ok) {
      const { name = '', message = `status ${response.status}` } = answer ?? {};
      return { ok: false, problem: PROBLEMS[name] ?? `Resend refused this: ${message}` };
    }
    const errors: { index: number; message: string }[] = answer?.errors ?? [];
    return { ok: true, rejected: new Map(errors.map((e) => [e.index, e.message])) };
  } catch (error) {
    console.error('Reaching Resend failed', error);
    return { ok: false, problem: 'We couldn’t reach Resend. Continue in a minute.' };
  }
}
