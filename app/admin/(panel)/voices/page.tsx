import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { voiceSource, type Voice } from '@/lib/courses';
import { query } from '@/lib/db';

export default async function Voices() {
  await requireAdmin();
  const voices = await query<Voice>(
    'SELECT id, name, level, batch, quote, featured, published FROM voices ORDER BY position, id',
  );
  return (
    <div className="stack-24">
      <div className="heading-row">
        <h1>Student voices</h1>
        <Link className="button small" href="/admin/voices/new">Add a voice</Link>
      </div>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Student voices">
        <table className="records">
          <thead>
            <tr>
              <th scope="col">Student</th>
              <th scope="col">Quote</th>
              <th scope="col">Shown</th>
            </tr>
          </thead>
          <tbody>
            {voices.map((v) => (
              <tr key={v.id}>
                <th scope="row">
                  <Link href={`/admin/voices/${v.id}`}>{v.name}</Link>
                  <br />
                  <span className="muted">{voiceSource(v)}</span>
                </th>
                <td className="wide">{v.quote}</td>
                <td>{!v.published ? 'Hidden' : v.featured ? 'Homepage and Student voice' : 'Student voice'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
