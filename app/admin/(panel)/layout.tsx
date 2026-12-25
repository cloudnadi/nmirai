import type { ReactNode } from 'react';
import { Logo } from '@/components/logo';
import { Nav } from '@/components/nav';
import { requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';
import { logOut } from '../actions';

export default async function PanelLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const [open] = await query<{ count: number }>('SELECT count(*)::int AS count FROM messages WHERE NOT handled');
  return (
    <>
      <header className="wrap site-header">
        <Logo href="/admin" />
        <Nav
          label="Admin"
          items={[
            { href: '/admin', label: 'Registrations', exact: true, also: '/admin/registrations' },
            { href: '/admin/messages', label: open?.count ? `Messages (${open.count})` : 'Messages' },
            { href: '/admin/emails', label: 'Emails' },
            { href: '/admin/courses', label: 'Courses' },
            { href: '/admin/voices', label: 'Student voices' },
          ]}
        />
        <div className="admin-links">
          <a href="/" target="_blank">View website</a>
          <form action={logOut}><button type="submit" className="text-button">Log out</button></form>
        </div>
      </header>
      <main className="wrap admin-main">{children}</main>
    </>
  );
}
