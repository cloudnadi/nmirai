import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE, adminConfig, tokenIsValid } from './session.ts';

export async function isAdmin() {
  const config = adminConfig();
  return config !== null && tokenIsValid((await cookies()).get(SESSION_COOKIE)?.value, config);
}

/** Call first in every admin page and action: a layout check alone doesn't protect them. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect('/admin/login');
}
