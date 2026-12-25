import Link from 'next/link';
import { EmailSetup } from '@/components/email-setup';
import { requireAdmin } from '@/lib/auth';
import { KINDS, emailConfig } from '@/lib/email';
import { formatWhen } from '@/lib/format';
import { listEmails, type Email } from '@/lib/mailing';
import { STATUSES, isStatus } from '@/lib/validation';

const progress = (e: Email) =>
  e.state === 'draft' ? 'Draft' : e.state === 'sent' ? `Sent to ${e.sent}` : `Sent to ${e.sent}, ${e.waiting} waiting`;

export default async function Emails() {
  await requireAdmin();
  const emails = await listEmails();
  return (
    <div className="stack-24">
      <div className="heading-row">
        <h1>Emails</h1>
        <Link className="button small" href="/admin/emails/new">Write an email</Link>
      </div>
      {!emailConfig() && <EmailSetup />}
      {emails.length === 0 ? (
        <p className="empty">Exam notices, class news and promotions you write will show here.</p>
      ) : (
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Emails">
          <table className="records">
            <thead>
              <tr>
                <th scope="col">Subject</th>
                <th scope="col">Type</th>
                <th scope="col">To</th>
                <th scope="col">Progress</th>
                <th scope="col">Written (IST)</th>
              </tr>
            </thead>
            <tbody>
              {emails.map((e) => (
                <tr key={e.id}>
                  <th scope="row"><Link href={`/admin/emails/${e.id}`}>{e.subject}</Link></th>
                  <td>{KINDS[e.kind]}</td>
                  <td>{e.level || 'Every course'}{isStatus(e.status) && `, ${STATUSES[e.status]}`}</td>
                  <td>{progress(e)}</td>
                  <td>{formatWhen(e.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
