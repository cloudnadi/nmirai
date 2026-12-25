import Link from 'next/link';

export function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="logo">
      <svg width="42" height="42" viewBox="0 0 42 42" aria-hidden="true">
        <circle cx="21" cy="21" r="21" fill="#c8102e" />
        <g fill="#ffffff" textAnchor="middle">
          <text x="14" y="27" fontSize="17" fontWeight="900">N</text>
          <text x="29" y="19" fontSize="12" fontWeight="700">未</text>
          <text x="29" y="32" fontSize="12" fontWeight="700">来</text>
        </g>
      </svg>
      <span>NMirai</span>
    </Link>
  );
}
