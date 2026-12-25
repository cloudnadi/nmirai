import type { Metadata } from 'next';
import { Zen_Kaku_Gothic_New } from 'next/font/google';
import type { ReactNode } from 'react';
import { Analytics } from '@vercel/analytics/next';
import { SITE_URL } from '@/lib/site';
import './globals.css';

const font = Zen_Kaku_Gothic_New({ weight: ['500', '700', '900'], subsets: ['latin'], display: 'swap', variable: '--font' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'NMirai | Online Japanese classes and JLPT preparation', template: '%s | NMirai' },
  description:
    'Learn Japanese online with confidence and prepare for the JLPT. Your first two classes are free.',
  openGraph: { siteName: 'NMirai', type: 'website' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={font.variable}>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
