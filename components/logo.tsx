import Image from 'next/image';
import Link from 'next/link';

export function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="logo">
      <Image src="/logo.png" alt="" width={48} height={46} loading="eager" />
      <span>NMirai</span>
    </Link>
  );
}
