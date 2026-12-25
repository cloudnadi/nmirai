'use server';

import { getCourses } from '@/lib/content';
import { hasDatabase, query } from '@/lib/db';
import { invalid, type FormState } from '@/lib/form-state';
import { withinLimit } from '@/lib/rate-limit';
import { WHATSAPP_NUMBER } from '@/lib/site';
import { parseContact, parseRegistration } from '@/lib/validation';

const FAILED: FormState = { message: `We couldn’t send this. Please try again, or WhatsApp us on ${WHATSAPP_NUMBER}.` };
const TOO_MANY: FormState = {
  message: `We’ve received several forms from you already. Please WhatsApp us on ${WHATSAPP_NUMBER} instead.`,
};

const isBot = (form: FormData) => Boolean(form.get('nm_ref'));

export async function register(_: FormState, form: FormData): Promise<FormState> {
  if (isBot(form)) return { ok: true };
  const parsed = parseRegistration(form);
  if (!parsed.ok) return invalid(parsed.errors);
  const { name, email, phone, level, current_level, message } = parsed.data;
  if (!hasDatabase()) return FAILED;
  try {
    const course = (await getCourses()).find((c) => c.level === level);
    if (!course?.registration_open) return invalid({ level: `Registration for ${level} is closed.` });
    // Generous, because a family or college can share one address.
    if (!(await withinLimit('form', 20, 60))) return TOO_MANY;
    await query(
      `INSERT INTO registrations (name, email, phone, level, current_level, message)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [name, email, phone, level, current_level, message],
    );
    return { ok: true };
  } catch (error) {
    console.error('Saving a registration failed', error);
    return FAILED;
  }
}

export async function sendMessage(_: FormState, form: FormData): Promise<FormState> {
  if (isBot(form)) return { ok: true };
  const parsed = parseContact(form);
  if (!parsed.ok) return invalid(parsed.errors);
  const { name, email, phone, message } = parsed.data;
  if (!hasDatabase()) return FAILED;
  try {
    if (!(await withinLimit('form', 20, 60))) return TOO_MANY;
    await query('INSERT INTO messages (name, email, phone, message) VALUES ($1, $2, $3, $4)', [
      name,
      email,
      phone,
      message,
    ]);
    return { ok: true };
  } catch (error) {
    console.error('Saving a message failed', error);
    return FAILED;
  }
}
