import 'server-only';
import { isLevel, type Level } from './courses.ts';
import { query } from './db.ts';
import { isStatus, type Status } from './validation.ts';

export type Registration = {
  id: number;
  name: string;
  phone: string;
  email: string;
  age: number;
  level: Level;
  goal: string;
  source: string;
  message: string;
  status: Status;
  notes: string;
  created_at: Date;
};

export type Filters = { q?: string; level?: string; status?: string };

export const PAGE_SIZE = 50;

function where({ q, level, status }: Filters) {
  const values: unknown[] = [];
  const parts: string[] = [];
  if (isLevel(level)) parts.push(`level = $${values.push(level)}`);
  if (isStatus(status)) parts.push(`status = $${values.push(status)}`);
  const search = q?.trim();
  if (search) {
    const slot = `$${values.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`)}`;
    parts.push(`(name ILIKE ${slot} OR email ILIKE ${slot} OR phone ILIKE ${slot})`);
  }
  return { clause: parts.length ? `WHERE ${parts.join(' AND ')}` : '', values };
}

export async function listRegistrations(filters: Filters, page?: number) {
  const { clause, values } = where(filters);
  const paging = page ? `LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}` : '';
  return query<Registration>(
    `SELECT * FROM registrations ${clause} ORDER BY created_at DESC, id DESC ${paging}`,
    values,
  );
}

export async function countRegistrations(filters: Filters) {
  const { clause, values } = where(filters);
  const [row] = await query<{ count: number }>(`SELECT count(*)::int AS count FROM registrations ${clause}`, values);
  return row?.count ?? 0;
}

export async function getRegistration(id: number) {
  const [row] = await query<Registration>('SELECT * FROM registrations WHERE id = $1', [id]);
  return row ?? null;
}
