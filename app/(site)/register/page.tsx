import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionForm, Checkbox, Field, Trap } from '@/components/action-form';
import { getCourses } from '@/lib/content';
import { coursePath, formatDate, formatFee, timeIST } from '@/lib/courses';
import { WHATSAPP_URL } from '@/lib/site';
import { GOALS, SOURCES } from '@/lib/validation';
import { register } from '../actions';

export const metadata: Metadata = {
  title: 'Register',
  description: 'Register for an NMirai Japanese course. Your first two classes are free.',
};

const choices = (values: readonly string[]) => [
  { value: '', label: 'Choose one', disabled: true },
  ...values.map((value) => ({ value, label: value })),
];

export default async function Register({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const { course: slug } = await searchParams;
  const courses = await getCourses();
  const chosen = courses.find((c) => c.registration_open && c.slug === slug);
  const anyOpen = courses.some((c) => c.registration_open);
  return (
    <>
      <section className="navy">
        <div className="wrap page-head">
          <div className="page-head-copy">
            <h1>Register for a course</h1>
            <p>
              We’ll send you the class details, with the Zoom link and payment link. Your first two classes are free. If
              you change your mind, just don’t go ahead with the payment.
            </p>
          </div>
        </div>
      </section>
      <section className="pale">
        <div className="wrap section form-page">
          <div className="form-card">
            {anyOpen ? (
              <ActionForm
                action={register}
                submit="Send registration"
                pending="Sending…"
                success={
                  <>
                    <h2>Thank you, we have your registration</h2>
                    <p>We’ll send your class details, with the Zoom link, to your WhatsApp number.</p>
                    <div className="actions">
                      <a className="button" href={WHATSAPP_URL}>Message us on WhatsApp</a>
                      <Link className="button outline" href="/">Go to the homepage</Link>
                    </div>
                  </>
                }
              >
                <Field
                  name="level"
                  label="Which course would you like to join?"
                  defaultValue={chosen?.level ?? ''}
                  options={[
                    { value: '', label: 'Choose a course', disabled: true },
                    ...courses.map((c) => ({
                      value: c.level,
                      label: c.registration_open
                        ? `${c.level}: ${c.days}, ${timeIST(c)}`
                        : `${c.level}: registration closed`,
                      disabled: !c.registration_open,
                    })),
                  ]}
                />
                <Field
                  name="goal"
                  label="Why would you like to learn Japanese?"
                  hint="Choose your main goal"
                  defaultValue=""
                  options={choices(GOALS)}
                />
                <Field
                  name="source"
                  label="How did you hear about NMirai?"
                  defaultValue=""
                  options={choices(SOURCES)}
                />
                <Field name="name" label="Name" autoComplete="name" />
                <Field name="age" label="Age" inputMode="numeric" />
                <Field
                  name="phone"
                  label="WhatsApp number"
                  hint="With country code, like +91 98765 43210. We’ll send the class link and updates here."
                  type="tel"
                  autoComplete="tel"
                />
                <Field name="email" label="Email" hint="For class and exam notices." type="email" autoComplete="email" />
                <Field name="message" label="Anything we should know?" rows={4} optional />
                <Checkbox name="offers_ok" label="Also email me about new batches and offers" />
                <Trap />
              </ActionForm>
            ) : (
              <div className="form-done">
                <h2>Registration is closed right now</h2>
                <p>Message us on WhatsApp to hear about the next batch.</p>
                <div className="actions"><a className="button" href={WHATSAPP_URL}>Open WhatsApp</a></div>
              </div>
            )}
          </div>
          <aside className="course-list">
            <h2>The courses</h2>
            <ul>
              {courses.map((c) => (
                <li key={c.level}>
                  <Link href={coursePath(c)}>{c.level}</Link>
                  <div>
                    <strong>{formatFee(c.fee_inr)}</strong>
                    <br />
                    {c.days}, {timeIST(c)}
                    <br />
                    Begins {formatDate(c.start_date)}
                  </div>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>
    </>
  );
}
