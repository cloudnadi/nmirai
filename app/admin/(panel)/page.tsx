import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getAllCourses } from '@/lib/content';
import { formatWhen, positiveInt, whatsappLink } from '@/lib/format';
import { PAGE_SIZE, countRegistrations, listRegistrations, type Filters } from '@/lib/registrations';
import { STATUSES } from '@/lib/validation';

export default async function Registrations({ searchParams }: { searchParams: Promise<Filters & { page?: string }> }) {
  await requireAdmin();
  const { page: pageParam, q = '', level = '', status = '' } = await searchParams;
  const filters = { q, level, status };
  const page = positiveInt(pageParam) ?? 1;
  const [rows, total, courses] = await Promise.all([
    listRegistrations(filters, page),
    countRegistrations(filters),
    getAllCourses(),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const active = Object.entries(filters).filter(([, value]) => value);
  const link = (path: string, extra: Record<string, string> = {}) =>
    `${path}?${new URLSearchParams({ ...Object.fromEntries(active), ...extra })}`;

  return (
    <div className="stack-24">
      <div className="heading-row">
        <h1>Registrations</h1>
        {/* A plain link: Next would try to open the download as a page. */}
        {total > 0 && <a className="button outline small" href={link('/admin/export')}>Download for Excel</a>}
      </div>

      <form className="toolbar" action="/admin">
        <label>Search<input type="search" name="q" defaultValue={q} placeholder="Name, email or phone" /></label>
        <label>
          Course
          <select name="level" defaultValue={level}>
            <option value="">All</option>
            {courses.map((c) => <option key={c.slug}>{c.level}</option>)}
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue={status}>
            <option value="">All</option>
            {Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button type="submit" className="button small">Show</button>
        {active.length > 0 && <Link href="/admin">Clear</Link>}
      </form>

      <p className="muted">{total === 1 ? '1 registration' : `${total} registrations`}</p>

      {rows.length === 0 ? (
        <p className="empty">
          {active.length > 0 ? 'No registrations match.' : 'New registrations from the website will show here.'}
        </p>
      ) : (
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Registrations">
          <table className="records">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Course</th>
                <th scope="col">Status</th>
                <th scope="col">Contact</th>
                <th scope="col">Main goal</th>
                <th scope="col">Received (IST)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <th scope="row"><Link href={`/admin/registrations/${r.id}`}>{r.name}</Link></th>
                  <td>{r.level}</td>
                  <td><span className={`status ${r.status}`}>{STATUSES[r.status]}</span></td>
                  <td>
                    <a href={whatsappLink(r.phone)}>{r.phone}</a>
                    <br />
                    <a href={`mailto:${r.email}`}>{r.email}</a>
                  </td>
                  <td>{r.goal}</td>
                  <td>{formatWhen(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="pager">
          {page > 1 && <Link href={link('/admin', { page: String(page - 1) })}>Newer</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link href={link('/admin', { page: String(page + 1) })}>Older</Link>}
        </nav>
      )}
    </div>
  );
}
