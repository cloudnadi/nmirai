import Link from 'next/link';
import { ConfirmButton } from '@/components/confirm-button';
import { requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';
import { formatWhen, positiveInt, whatsappLink } from '@/lib/format';
import { deleteMessage, setMessageHandled } from '../../actions';

type Message = {
  id: number;
  name: string;
  email: string;
  phone: string;
  message: string;
  handled: boolean;
  created_at: Date;
};

const PAGE_SIZE = 30;

export default async function Messages({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin();
  const page = positiveInt((await searchParams).page) ?? 1;
  // One extra row says whether there is another page.
  const found = await query<Message>(
    'SELECT * FROM messages ORDER BY handled, created_at DESC, id DESC LIMIT $1 OFFSET $2',
    [PAGE_SIZE + 1, (page - 1) * PAGE_SIZE],
  );
  const messages = found.slice(0, PAGE_SIZE);
  return (
    <div className="stack-24">
      <h1>Messages</h1>
      {messages.length === 0 && <p className="empty">Messages from the contact form will show here.</p>}
      {messages.map((m) => (
        <article key={m.id} className={m.handled ? 'message handled' : 'message'}>
          <h2>{m.name}{m.handled && <span className="status closed">Done</span>}</h2>
          <p className="muted">
            {formatWhen(m.created_at)} IST · <a href={`mailto:${m.email}`}>{m.email}</a>
            {m.phone && <> · <a href={whatsappLink(m.phone)}>{m.phone}</a></>}
          </p>
          <p className="prewrap">{m.message}</p>
          <div className="row-actions">
            <form action={setMessageHandled.bind(null, m.id, !m.handled)}>
              <button type="submit" className="text-button">{m.handled ? 'Mark as not done' : 'Mark as done'}</button>
            </form>
            <ConfirmButton
              action={deleteMessage.bind(null, m.id)}
              label="Delete"
              question={`Delete the message from ${m.name}? This can’t be undone.`}
            />
          </div>
        </article>
      ))}
      {(page > 1 || found.length > PAGE_SIZE) && (
        <nav aria-label="Pages" className="pager">
          {page > 1 && <Link href={`/admin/messages?page=${page - 1}`}>Previous</Link>}
          {found.length > PAGE_SIZE && <Link href={`/admin/messages?page=${page + 1}`}>Next</Link>}
        </nav>
      )}
    </div>
  );
}
