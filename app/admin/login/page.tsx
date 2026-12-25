import { redirect } from 'next/navigation';
import { ActionForm, Field } from '@/components/action-form';
import { Logo } from '@/components/logo';
import { isAdmin } from '@/lib/auth';
import { hasDatabase } from '@/lib/db';
import { adminConfig } from '@/lib/session';
import { logIn } from '../actions';

export default async function Login() {
  if (await isAdmin()) redirect('/admin');
  return (
    <main className="login">
      <Logo />
      <div className="form-card">
        <h1>Admin</h1>
        {adminConfig() && hasDatabase() ? (
          <ActionForm action={logIn} submit="Log in" pending="Logging in…">
            <Field name="password" label="Password" type="password" autoComplete="current-password" />
          </ActionForm>
        ) : (
          <>
            <p>Admin isn’t set up yet. In the Vercel project:</p>
            <ul>
              {!hasDatabase() && <li>Connect a Postgres database, which sets <code>DATABASE_URL</code>.</li>}
              {!adminConfig() && (
                <li>
                  Set <code>ADMIN_PASSWORD</code> (12 characters or more) and <code>SESSION_SECRET</code> (32 or more).
                </li>
              )}
            </ul>
            <p>Then redeploy.</p>
          </>
        )}
      </div>
    </main>
  );
}
