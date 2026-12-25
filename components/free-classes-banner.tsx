import Link from 'next/link';
import { formatDate, nextStart, registerPath, type Course } from '@/lib/courses';
import { WHATSAPP_URL } from '@/lib/site';

export function FreeClassesBanner({ courses }: { courses: Course[] }) {
  const start = nextStart(courses);
  return (
    <section className="red">
      <div className="wrap banner">
        <div>
          <h2>Your first two classes are free</h2>
          <p>
            {start && `Next classes begin ${formatDate(start)}. `}One form covers N5, N4, N3 and N2.
          </p>
        </div>
        <div className="actions">
          <Link className="button white" href={registerPath()}>Register now</Link>
          <a className="button ghost" href={WHATSAPP_URL}>Ask on WhatsApp</a>
        </div>
      </div>
    </section>
  );
}
