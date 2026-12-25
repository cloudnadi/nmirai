import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionForm, Field } from '@/components/action-form';
import { ConfirmButton } from '@/components/confirm-button';
import { EmailSetup } from '@/components/email-setup';
import { requireAdmin } from '@/lib/auth';
import { KINDS, emailConfig, renderEmail } from '@/lib/email';
import { formatWhen, positiveInt } from '@/lib/format';
import { countAudience, getEmail, listFailed } from '@/lib/mailing';
import { STATUSES, isStatus } from '@/lib/validation';
import { deleteEmail, sendEmail, sendTestEmail } from '../../../actions';

// Long enough for the sending in lib/mailing.ts, which stops itself after 40 seconds.
export const maxDuration = 60;

const people = (count: number) => (count === 1 ? '1 person' : `${count} people`);

export default async function EmailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = positiveInt((await params).id);
  const email = (id && (await getEmail(id))) || notFound();
  const draft = email.state === 'draft';
  const ready = emailConfig() !== null;
  const [audience, failed] = await Promise.all([draft ? countAudience(email) : 0, listFailed(email.id)]);
  const preview = renderEmail(email, 'Asha', '#');
  return (
    <div className="stack-24 narrow">
      <Link href="/admin/emails">All emails</Link>
      <div className="heading-row">
        <h1>{preview.subject}</h1>
        {draft && <Link className="button outline small" href={`/admin/emails/${email.id}/edit`}>Edit</Link>}
      </div>
      <dl className="details">
        <div><dt>Type</dt><dd>{KINDS[email.kind]}</dd></div>
        <div>
          <dt>To</dt>
          <dd>
            {email.level || 'Every course'}, {isStatus(email.status) ? STATUSES[email.status] : 'everyone except Closed'}
          </dd>
        </div>
        {draft ? (
          <div><dt>Will go to</dt><dd>{people(audience)}</dd></div>
        ) : (
          <>
            <div><dt>Sent to</dt><dd>{people(email.sent)}</dd></div>
            {email.waiting > 0 && <div><dt>Still waiting</dt><dd>{people(email.waiting)}</dd></div>}
            {email.sent_at && <div><dt>Finished (IST)</dt><dd>{formatWhen(email.sent_at)}</dd></div>}
          </>
        )}
      </dl>

      {email.problem && <p role="alert" className="notice bad">{email.problem}</p>}
      {email.busy && <p className="notice good">This is being sent now. Reload the page to see how far it is.</p>}

      {/* Sandboxed, and the text in it is escaped. */}
      <iframe className="email-preview" title="Preview" sandbox="" srcDoc={preview.html} />

      {!ready && email.state !== 'sent' && <EmailSetup />}
      {ready && draft && (
        <div className="form-card">
          <ActionForm action={sendTestEmail.bind(null, email.id)} submit="Send a test" pending="Sending…">
            <Field name="address" label="Send a test to yourself" type="email" autoComplete="email" />
          </ActionForm>
        </div>
      )}
      {ready && draft && audience > 0 && (
        <ConfirmButton
          className="button"
          action={sendEmail.bind(null, email.id)}
          label={`Send to ${people(audience)}`}
          pending="Sending…"
          question={`Send “${email.subject}” to ${people(audience)} now? This can’t be undone.`}
        />
      )}
      {draft && audience === 0 && (
        <p className="muted">
          {email.kind === 'offer'
            ? 'Nobody in this group has agreed to promotions yet. People can agree on the registration form, or you can tick it on their registration once they tell you.'
            : 'Nobody matches this course and status yet.'}
        </p>
      )}
      {ready && email.state === 'sending' && !email.busy && (
        <ConfirmButton
          className="button"
          action={sendEmail.bind(null, email.id)}
          label={email.waiting > 0 ? `Continue sending to ${people(email.waiting)}` : 'Continue sending'}
          pending="Sending…"
          question="Send this to the people still waiting?"
        />
      )}

      {failed.length > 0 && (
        <div className="panel stack-16">
          <h2>Not sent to {people(failed.length)}</h2>
          <ul>{failed.map((f) => <li key={f.address}>{f.name}, {f.address}: {f.problem}</li>)}</ul>
        </div>
      )}
      {draft && (
        <ConfirmButton
          action={deleteEmail.bind(null, email.id)}
          label="Delete this draft"
          question="Delete this draft? This can’t be undone."
        />
      )}
    </div>
  );
}
