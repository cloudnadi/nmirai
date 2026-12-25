import type { Metadata } from 'next';
import Link from 'next/link';
import { FreeClassesBanner } from '@/components/free-classes-banner';
import { getCourses } from '@/lib/content';
import { coursePath, formatDate, formatFee, nextStart, registerPath, timeIST, timeJST } from '@/lib/courses';
import { WHATSAPP_URL } from '@/lib/site';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Courses',
  description: 'Compare fees, days and times for the NMirai online Japanese courses.',
};

export default async function Courses() {
  const courses = await getCourses();
  const start = nextStart(courses);
  return (
    <>
      <section className="navy">
        <div className="wrap page-head">
          <div className="page-head-copy">
            <h1>Get ready to pass the 2027 JLPT</h1>
            <p>Live and hybrid online courses. Your first two classes are free.</p>
            <div className="actions"><Link className="button" href={registerPath()}>Register now</Link></div>
          </div>
          {start && (
            <div className="calendar">
              <div>{formatDate(start, { month: 'long', year: 'numeric' })}</div>
              <strong>{formatDate(start, { day: 'numeric' })}</strong>
              <p>{formatDate(start, { weekday: 'long' })}, next classes begin</p>
            </div>
          )}
        </div>
      </section>

      <section className="wrap section stack">
        <h2>Compare the courses</h2>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Course comparison">
          <table className="compare">
            <thead>
              <tr>
                <th scope="col">Course</th>
                <th scope="col">You should have</th>
                <th scope="col">Format</th>
                <th scope="col">Days</th>
                <th scope="col">Time</th>
                <th scope="col">Ends (tentative)</th>
                <th scope="col">Fee</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((course) => (
                <tr key={course.level}>
                  <th scope="row"><Link href={coursePath(course)}>{course.level}</Link></th>
                  <td>{course.requirement}</td>
                  <td>{course.format}</td>
                  <td><strong>{course.days}</strong><br />{course.days_note}</td>
                  <td><strong>{timeIST(course)}</strong><br />{timeJST(course)}</td>
                  <td>{course.ends}</td>
                  <td className="fee">{formatFee(course.fee_inr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="pale">
        <div className="wrap section stack">
          <h2>Which one is yours?</h2>
          <div className="grid cards-240">
            {courses.map((course) => (
              <Link key={course.level} href={coursePath(course)} className="choice">
                <span>{course.guide || course.requirement}</span>
                <span className="link">Go to {course.level}</span>
              </Link>
            ))}
          </div>
          <p>Not sure? <a href={WHATSAPP_URL} className="strong-link">Ask us on WhatsApp</a>.</p>
        </div>
      </section>

      <FreeClassesBanner courses={courses} />
    </>
  );
}
