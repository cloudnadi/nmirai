import type { Metadata } from 'next';
import { ActionForm } from '@/components/action-form';
import { hasDatabase } from '@/lib/db';
import { findRecipient } from '@/lib/mailing';
import { WHATSAPP_URL } from '@/lib/site';
import { stopEmails } from '../../actions';

export const metadata: Metadata = { title: 'Stop emails', robots: { index: false, follow: false } };

export default async function Unsubscribe({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const person = hasDatabase() ? await findRecipient(token) : null;
  return (
    <section className="pale">
      <div className="wrap section">
        <div className="form-card narrow stack-24">
          {person ? (
            <ActionForm
              action={stopEmails.bind(null, token)}
              submit="Stop these emails"
              pending="Stopping…"
              success={
                <>
                  <h1>You won’t get these emails any more</h1>
                  <p>An email that is already on its way may still arrive.</p>
                </>
              }
            >
              <h1>Stop emails from NMirai?</h1>
              <p>
                {person.kind === 'offer'
                  ? 'We’ll stop emailing you about new batches and offers. If you’re a student, you’ll still get class and exam notices.'
                  : 'We’ll stop all emails to you, including class and exam notices.'}
              </p>
            </ActionForm>
          ) : (
            <>
              <h1>This link doesn’t work</h1>
              <p>Message us on WhatsApp and we’ll stop the emails for you.</p>
              <div className="actions"><a className="button" href={WHATSAPP_URL}>Message us on WhatsApp</a></div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
