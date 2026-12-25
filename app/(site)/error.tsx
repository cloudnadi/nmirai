'use client';

import { WHATSAPP_URL } from '@/lib/site';

export default function SiteError({ reset }: { reset: () => void }) {
  return (
    <section className="wrap section stack">
      <h1>This page didn’t load</h1>
      <p className="lead">Please try again. If it keeps happening, message us on WhatsApp.</p>
      <div className="actions">
        <button className="button" type="button" onClick={reset}>Try again</button>
        <a className="button outline" href={WHATSAPP_URL}>Ask on WhatsApp</a>
      </div>
    </section>
  );
}
