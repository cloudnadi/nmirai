import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getAllCourses } from '@/lib/content';
import { formatDate, formatFee, timeIST } from '@/lib/courses';

export default async function Courses() {
  await requireAdmin();
  const courses = await getAllCourses();
  return (
    <div className="stack-24">
      <div className="heading-row">
        <h1>Courses</h1>
        <Link className="button small" href="/admin/courses/new">Add a course</Link>
      </div>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Courses">
        <table className="records">
          <thead>
            <tr>
              <th scope="col">Course</th>
              <th scope="col">Fee</th>
              <th scope="col">Days</th>
              <th scope="col">Time</th>
              <th scope="col">Begins</th>
              <th scope="col">Registration</th>
              <th scope="col">Website</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c) => (
              <tr key={c.level}>
                <th scope="row"><Link href={`/admin/courses/${c.slug}`}>Edit {c.level}</Link></th>
                <td>{formatFee(c.fee_inr)}</td>
                <td>{c.days}</td>
                <td>{timeIST(c)}</td>
                <td>{formatDate(c.start_date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</td>
                <td>{c.registration_open ? 'Open' : 'Closed'}</td>
                <td>{c.published ? 'Shown' : 'Hidden'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
