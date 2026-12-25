'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { isLevel } from '@/lib/courses';
import { hasDatabase, query } from '@/lib/db';
import { invalid, type FormState } from '@/lib/form-state';
import { withinLimit } from '@/lib/rate-limit';
import { SESSION_COOKIE, SESSION_SECONDS, adminConfig, createToken, passwordMatches } from '@/lib/session';
import { isStatus, parseCourse, parseVoice } from '@/lib/validation';

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/admin',
} as const;

const refreshSite = () => revalidatePath('/', 'layout');

export async function logIn(_: FormState, form: FormData): Promise<FormState> {
  const config = adminConfig();
  if (!config || !hasDatabase()) return { message: 'Admin isn’t set up yet.' };
  if (!(await withinLimit('login', 10, 15))) return { message: 'Too many attempts. Try again in 15 minutes.' };
  if (!passwordMatches(String(form.get('password') ?? ''), config)) {
    return { errors: { password: 'That password isn’t right.' } };
  }
  (await cookies()).set(SESSION_COOKIE, createToken(config), { ...cookieOptions, maxAge: SESSION_SECONDS });
  redirect('/admin');
}

export async function logOut() {
  (await cookies()).set(SESSION_COOKIE, '', { ...cookieOptions, maxAge: 0 });
  redirect('/admin/login');
}

export async function saveRegistration(id: number, _: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const status = form.get('status');
  const notes = String(form.get('notes') ?? '').trim();
  if (!isStatus(status)) return invalid({ status: 'Choose a status.' });
  if (notes.length > 4000) return invalid({ notes: 'Please keep this under 4000 characters.' });
  await query('UPDATE registrations SET status = $2, notes = $3 WHERE id = $1', [id, status, notes]);
  revalidatePath('/admin', 'layout');
  return { ok: true, message: 'Saved.' };
}

export async function deleteRegistration(id: number) {
  await requireAdmin();
  await query('DELETE FROM registrations WHERE id = $1', [id]);
  redirect('/admin');
}

export async function setMessageHandled(id: number, handled: boolean) {
  await requireAdmin();
  await query('UPDATE messages SET handled = $2 WHERE id = $1', [id, handled]);
  revalidatePath('/admin', 'layout');
}

export async function deleteMessage(id: number) {
  await requireAdmin();
  await query('DELETE FROM messages WHERE id = $1', [id]);
  revalidatePath('/admin', 'layout');
}

export async function saveCourse(level: string, _: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  if (!isLevel(level)) return { message: 'That course doesn’t exist.' };
  const parsed = parseCourse(form);
  if (!parsed.ok) return invalid(parsed.errors);
  const c = parsed.data;
  await query(
    `UPDATE courses SET
       fee_inr = $2, format = $3, requirement = $4, days = $5, days_note = $6, start_time = $7, end_time = $8,
       start_date = $9, ends = $10, summary = $11, outcome = $12, teacher_name = $13, teacher_name_ja = $14,
       teacher_note = $15, registration_open = $16, updated_at = now()
     WHERE level = $1`,
    [
      level, c.fee_inr, c.format, c.requirement, c.days, c.days_note, c.start_time, c.end_time,
      c.start_date, c.ends, c.summary, c.outcome, c.teacher_name, c.teacher_name_ja,
      c.teacher_note, c.registration_open,
    ],
  );
  refreshSite();
  return { ok: true, message: 'Saved. The website now shows this.' };
}

export async function saveVoice(id: number | null, _: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = parseVoice(form);
  if (!parsed.ok) return invalid(parsed.errors);
  const { name, level, batch, quote, featured, published } = parsed.data;
  const values = [name, level, batch, quote, featured, published];
  if (id === null) {
    // New voices go first.
    await query(
      `INSERT INTO voices (name, level, batch, quote, featured, published, position)
       VALUES ($1, $2, $3, $4, $5, $6, (SELECT coalesce(min(position), 0) - 1 FROM voices))`,
      values,
    );
  } else {
    await query(
      `UPDATE voices SET name = $1, level = $2, batch = $3, quote = $4, featured = $5, published = $6 WHERE id = $7`,
      [...values, id],
    );
  }
  refreshSite();
  redirect('/admin/voices');
}

export async function deleteVoice(id: number) {
  await requireAdmin();
  await query('DELETE FROM voices WHERE id = $1', [id]);
  refreshSite();
  redirect('/admin/voices');
}
