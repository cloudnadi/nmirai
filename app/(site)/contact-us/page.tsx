import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionForm, Field, Trap } from '@/components/action-form';
import { FreeClassesBanner } from '@/components/free-classes-banner';
import { getCourses } from '@/lib/content';
import { WHATSAPP_NUMBER, WHATSAPP_URL } from '@/lib/site';
import { sendMessage } from '../actions';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Ask NMirai about levels, days or fees, by WhatsApp or with the contact form.',
};

export default async function Contact() {
  const courses = await getCourses();
  return (
    <>
      <section className="navy">
        <div className="wrap section stack">
          <h1>Reach us</h1>
          <div className="grid cards-340 contact">
            <div className="panel">
              <h2>WhatsApp us</h2>
              <p className="muted">Ask about levels, days or fees.</p>
              <p className="phone">{WHATSAPP_NUMBER}</p>
              <a className="button" href={WHATSAPP_URL}>Open WhatsApp</a>
            </div>
            <div className="panel" id="write">
              <h2>Write to us</h2>
              <ActionForm
                action={sendMessage}
                submit="Send message"
                pending="Sending…"
                success={<p><strong>Thank you, we have your message.</strong> We’ll reply by email or WhatsApp.</p>}
              >
                <Field name="name" label="Your name" autoComplete="name" />
                <Field name="email" label="Email" type="email" autoComplete="email" />
                <Field
                  name="phone"
                  label="WhatsApp number"
                  hint="With country code, like +91 98765 43210"
                  type="tel"
                  autoComplete="tel"
                  optional
                />
                <Field name="message" label="Your question" rows={5} />
                <Trap />
              </ActionForm>
            </div>
          </div>
        </div>
      </section>
      <section className="wrap section stack">
        <h2>Before you write</h2>
        <div className="grid cards-280 quick-links">
          <Link href="/course-details">Compare fees, days and times</Link>
          <Link href="/course-details">Find your level</Link>
          <Link href="/student-voice">Read what students say</Link>
        </div>
      </section>
      <FreeClassesBanner courses={courses} />
    </>
  );
}
