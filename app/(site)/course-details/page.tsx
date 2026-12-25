import type { Metadata } from 'next';
import Link from 'next/link';
import { FreeClassesBanner } from '@/components/free-classes-banner';
import { getCourses } from '@/lib/content';
import { coursePath, formatDate, formatFee, nextStart, registerPath, timeIST, timeJST, type Level } from '@/lib/courses';
import { WHATSAPP_URL } from '@/lib/site';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Courses',
  description: 'Compare fees, days and times for the JLPT N5, N4, N3 and N2 online courses.',
};

const GUIDE: Record<Level, string> = {
  N5: 'I am new to Japanese',
  N4: 'I have N5, or 150 hours of N5 study',
  N3: 'I have passed N4',
  N2: 'I have passed N3',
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
            <p>Four live and hybrid courses, N5 to N2. Your first two classes are free.</p>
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
        <h2>Compare the four courses</h2>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Course comparison">
          <table className="compare">
            <thead>
              <tr>
                <th scope="col">Level</th>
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
                  <th scope="row"><Link href={coursePath(course.level)}>{course.level}</Link></th>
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
            {courses.map(({ level }) => (
              <Link key={level} href={coursePath(level)} className="choice">
                <span>{GUIDE[level]}</span>
                <span className="link">Go to {level}</span>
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
