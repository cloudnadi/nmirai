import type { ReactNode } from 'react';
import Link from 'next/link';
import { Logo } from '@/components/logo';
import { Nav } from '@/components/nav';
import { WHATSAPP_NUMBER, WHATSAPP_URL } from '@/lib/site';

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="wrap site-header">
        <Logo />
        <Nav
          label="Main"
          items={[
            { href: '/', label: 'Home', exact: true },
            { href: '/course-details', label: 'Courses' },
            { href: '/student-voice', label: 'Student voice' },
            { href: '/contact-us', label: 'Contact' },
            { href: '/register', label: 'Register' },
          ]}
        />
      </header>
      <main>{children}</main>
      <footer className="navy">
        <div className="wrap site-footer">
          <p>You deserve the best, and be at your best.</p>
          <div>
            <a href={WHATSAPP_URL}>WhatsApp {WHATSAPP_NUMBER}</a>
            <Link href="/contact-us#write">Write to us</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
