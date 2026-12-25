'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { getAllCourses } from '@/lib/content';
import { slugify } from '@/lib/courses';
import { hasDatabase, query } from '@/lib/db';
import { emailConfig, linkOrigin, renderEmail, sendGroup } from '@/lib/email';
import { invalid, type FormState } from '@/lib/form-state';
import { deliver, getEmail } from '@/lib/mailing';
import { withinLimit } from '@/lib/rate-limit';
import { SESSION_COOKIE, SESSION_SECONDS, adminConfig, createToken, passwordMatches } from '@/lib/session';
import { isStatus, parseAddress, parseCourse, parseEmail, parseVoice } from '@/lib/validation';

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
  await query('UPDATE registrations SET status = $2, notes = $3, offers_ok = $4 WHERE id = $1', [
    id, status, notes, form.get('offers_ok') === 'on',
  ]);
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

const isTaken = (error: unknown) => (error as { code?: string }).code === '23505';

/** `slug` is null for a new course. */
export async function saveCourse(slug: string | null, _: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = parseCourse(form);
  if (!parsed.ok) return invalid(parsed.errors);
  const c = parsed.data;
  const address = slug ?? slugify(c.level);
  if (!address) return invalid({ level: 'Use at least one English letter or number, for the page address.' });
  if (address === 'new') return invalid({ level: 'Choose another name.' });
  const values = [
    address, c.level, c.position, c.published, c.fee_inr, c.format, c.requirement, c.days, c.days_note,
    c.start_time, c.end_time, c.start_date, c.ends, c.summary, c.outcome, c.guide, c.books,
    c.teacher_name, c.teacher_name_ja, c.teacher_note, c.registration_open,
  ];
  const columns = `level, position, published, fee_inr, format, requirement, days, days_note,
    start_time, end_time, start_date, ends, summary, outcome, guide, books,
    teacher_name, teacher_name_ja, teacher_note, registration_open`;
  const slots = values.slice(1).map((_, i) => `$${i + 2}`).join(', ');
  try {
    if (slug === null) {
      await query(`INSERT INTO courses (slug, ${columns}) VALUES ($1, ${slots})`, values);
    } else {
      // Registrations follow a renamed course by themselves. Student voices are moved here.
      await query(
        `WITH moved AS (
           UPDATE voices SET level = $2 WHERE level = (SELECT level FROM courses WHERE slug = $1)
         )
         UPDATE courses SET (${columns}, updated_at) = (${slots}, now()) WHERE slug = $1`,
        values,
      );
    }
  } catch (error) {
    if (isTaken(error)) return invalid({ level: 'There is already a course with this name.' });
    throw error;
  }
  refreshSite();
  if (slug === null) redirect('/admin/courses');
  return { ok: true, message: c.published ? 'Saved. The website now shows this.' : 'Saved. This course is hidden.' };
}

export async function deleteCourse(slug: string) {
  await requireAdmin();
  // A course with registrations can only be hidden, so their records stay complete.
  await query(
    `DELETE FROM courses WHERE slug = $1
     AND NOT EXISTS (SELECT 1 FROM registrations WHERE registrations.level = courses.level)`,
    [slug],
  );
  refreshSite();
  redirect('/admin/courses');
}

export async function saveVoice(id: number | null, _: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const names = (await getAllCourses()).map((c) => c.level);
  if (id !== null) {
    // Keep the course a voice already has, even if that course was deleted.
    const [current] = await query<{ level: string | null }>('SELECT level FROM voices WHERE id = $1', [id]);
    if (current?.level) names.push(current.level);
  }
  const parsed = parseVoice(form, names);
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

/** `id` is null for a new email. */
export async function saveEmail(id: number | null, _: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = parseEmail(form, (await getAllCourses()).map((c) => c.level));
  if (!parsed.ok) return invalid(parsed.errors);
  const { kind, subject, body, level, status } = parsed.data;
  const values = [kind, subject, body, level, status];
  const [saved] =
    id === null
      ? await query<{ id: number }>(
          'INSERT INTO emails (kind, subject, body, level, status) VALUES ($1, $2, $3, $4, $5) RETURNING id',
          values,
        )
      : await query<{ id: number }>(
          `UPDATE emails SET kind = $1, subject = $2, body = $3, level = $4, status = $5
           WHERE id = $6 AND state = 'draft' RETURNING id`,
          [...values, id],
        );
  if (!saved) return { message: 'This email has already been sent, so it can’t be changed.' };
  redirect(`/admin/emails/${saved.id}`);
}

export async function sendTestEmail(id: number, _: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = parseAddress(form);
  if (!parsed.ok) return invalid(parsed.errors);
  const config = emailConfig();
  const email = await getEmail(id);
  if (!config || !email) return { message: 'Sending isn’t set up yet.' };
  // The unsubscribe link in a test leads to a page that says it doesn't work, so nobody is unsubscribed by it.
  const { subject, text, html } = renderEmail(email, 'Asha', `${linkOrigin()}/unsubscribe/test`);
  const result = await sendGroup(config, `nmirai-test-${randomUUID()}`, [
    { to: parsed.data, subject: `[Test] ${subject}`, text, html },
  ]);
  if (!result.ok) return { message: result.problem };
  const rejected = result.rejected.get(0);
  return rejected ? { message: `Resend refused this: ${rejected}` } : { ok: true, message: `Test sent to ${parsed.data}.` };
}

export async function sendEmail(id: number) {
  await requireAdmin();
  await deliver(id);
  revalidatePath('/admin', 'layout');
}

export async function deleteEmail(id: number) {
  await requireAdmin();
  await query("DELETE FROM emails WHERE id = $1 AND state = 'draft'", [id]);
  redirect('/admin/emails');
}
