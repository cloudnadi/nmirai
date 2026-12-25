'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

type Item = { href: string; label: string; exact?: boolean; also?: string };

export function Nav({ label, items }: { label: string; items: Item[] }) {
  const pathname = usePathname();
  const isCurrent = ({ href, exact, also }: Item) =>
    pathname === href || (!exact && pathname.startsWith(`${href}/`)) || (also !== undefined && pathname.startsWith(also));
  return (
    <nav aria-label={label} className="nav">
      {items.map((item) => (
        <Link key={item.href} href={item.href} aria-current={isCurrent(item) ? 'page' : undefined}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
