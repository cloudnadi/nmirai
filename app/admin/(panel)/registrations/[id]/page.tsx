import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionForm, Checkbox, Field } from '@/components/action-form';
import { ConfirmButton } from '@/components/confirm-button';
import { requireAdmin } from '@/lib/auth';
import { formatWhen, positiveInt, whatsappLink } from '@/lib/format';
import { getUnsubscribe } from '@/lib/mailing';
import { getRegistration } from '@/lib/registrations';
import { STATUSES } from '@/lib/validation';
import { deleteRegistration, saveRegistration } from '../../../actions';

export default async function RegistrationPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = positiveInt((await params).id);
  const r = (id && (await getRegistration(id))) || notFound();
  const stopped = await getUnsubscribe(r.email);
  return (
    <div className="stack-24 narrow">
      <Link href="/admin">All registrations</Link>
      <h1>{r.name}</h1>
      <dl className="details">
        <div><dt>Course</dt><dd>{r.level}</dd></div>
        <div><dt>Main goal</dt><dd>{r.goal}</dd></div>
        <div><dt>Heard about us</dt><dd>{r.source}</dd></div>
        <div><dt>Age</dt><dd>{r.age}</dd></div>
        <div><dt>WhatsApp</dt><dd><a href={whatsappLink(r.phone)}>{r.phone}</a></dd></div>
        <div><dt>Email</dt><dd><a href={`mailto:${r.email}`}>{r.email}</a></dd></div>
        <div><dt>Received (IST)</dt><dd>{formatWhen(r.created_at)}</dd></div>
        {stopped && <div><dt>Unsubscribed</dt><dd>{stopped.everything ? 'From all emails' : 'From promotions'}</dd></div>}
        {r.message && <div><dt>Their note</dt><dd className="prewrap">{r.message}</dd></div>}
      </dl>
      <div className="form-card">
        <ActionForm action={saveRegistration.bind(null, r.id)} submit="Save" pending="Saving…">
          <Field
            name="status"
            label="Status"
            defaultValue={r.status}
            options={Object.entries(STATUSES).map(([value, label]) => ({ value, label }))}
          />
          <Field name="notes" label="Your notes" hint="Only you see these." rows={5} defaultValue={r.notes} optional />
          <Checkbox name="offers_ok" label="Agreed to promotional emails" defaultChecked={r.offers_ok} />
        </ActionForm>
      </div>
      <ConfirmButton
        action={deleteRegistration.bind(null, r.id)}
        label="Delete this registration"
        question={`Delete the registration from ${r.name}? This can’t be undone.`}
      />
    </div>
  );
}
