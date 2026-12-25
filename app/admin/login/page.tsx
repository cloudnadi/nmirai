import { redirect } from 'next/navigation';
import { ActionForm, Field } from '@/components/action-form';
import { Logo } from '@/components/logo';
import { isAdmin } from '@/lib/auth';
import { hasDatabase } from '@/lib/db';
import { configProblems } from '@/lib/session';
import { logIn } from '../actions';

export default async function Login() {
  if (await isAdmin()) redirect('/admin');
  const problems = configProblems();
  return (
    <main className="login">
      <Logo />
      <div className="form-card">
        <h1>Admin</h1>
        {problems.length === 0 && hasDatabase() ? (
          <ActionForm action={logIn} submit="Log in" pending="Logging in…">
            <Field name="password" label="Password" type="password" autoComplete="current-password" />
          </ActionForm>
        ) : (
          <>
            <p>Admin isn’t set up yet. In the Vercel project:</p>
            <ul>
              {!hasDatabase() && <li>Connect a Postgres database, which sets <code>DATABASE_URL</code>.</li>}
              {problems.map(({ name, minimum, problem }) => (
                <li key={name}>
                  <code>{name}</code>{' '}
                  {problem === 'missing'
                    ? `isn’t in this deployment. Set it to ${minimum} characters or more.`
                    : `is too short. It needs ${minimum} characters or more.`}
                </li>
              ))}
            </ul>
            <p>Then redeploy. Changes only reach new deployments.</p>
          </>
        )}
      </div>
    </main>
  );
}
