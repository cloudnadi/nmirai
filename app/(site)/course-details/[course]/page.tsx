import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FreeClassesBanner } from '@/components/free-classes-banner';
import { VoiceCard } from '@/components/voice-card';
import { getCourses, getPublishedVoices } from '@/lib/content';
import { coursePath, formatDate, formatFee, isJlpt, parseBooks, registerPath, timeIST, timeJST } from '@/lib/courses';
import { WHATSAPP_URL } from '@/lib/site';

export const revalidate = 3600;

type Props = { params: Promise<{ course: string }> };

export const generateStaticParams = async () => (await getCourses()).map(({ slug }) => ({ course: slug }));

async function find(params: Props['params']) {
  const { course: slug } = await params;
  const courses = await getCourses();
  const at = courses.findIndex((course) => course.slug === slug);
  const course = courses[at] ?? notFound();
  return { courses, course, previous: courses[at - 1], next: courses[at + 1] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { level } = (await find(params)).course;
  const name = isJlpt(level) ? `JLPT ${level}` : level;
  return { title: `${name} course`, description: `Fee, days, times and books for the NMirai ${name} course.` };
}

const Arrow = ({ back = false }) => (
  <svg width="22" height="16" viewBox="0 0 22 16" aria-hidden="true" className={back ? 'flip' : undefined}>
    <path d="M0 8h18M11 1l8 7-8 7" fill="none" stroke="currentColor" strokeWidth="3" />
  </svg>
);

const BOOK_COLORS = ['#c8102e', '#0f1e45', '#3f5ba3'];

export default async function CoursePage({ params }: Props) {
  const [{ courses, course, previous, next }, voices] = await Promise.all([find(params), getPublishedVoices()]);
  const { level } = course;
  const books = parseBooks(course.books);
  const levelVoices = voices.filter((v) => v.level === level);
  const voice = levelVoices.findLast((v) => !v.featured) ?? levelVoices[0];

  return (
    <>
      <section className="navy sign-section">
        <div className="wrap">
          <div className="sign">
            <div className="sign-face">
              {isJlpt(level) ? (
                <h1><span>JLPT</span> <span>{level}</span></h1>
              ) : (
                <h1 className="named">{level}</h1>
              )}
              <p>{course.format}</p>
            </div>
            <nav aria-label="Courses">
              {previous ? (
                <Link href={coursePath(previous)}><Arrow back />{previous.level}</Link>
              ) : (
                <span>Start here</span>
              )}
              {next ? <Link href={coursePath(next)}>{next.level}<Arrow /></Link> : <span>未来 Future<Arrow /></span>}
            </nav>
          </div>
        </div>
      </section>

      <section className="wrap section course">
        <div className="course-body">
          <div className="stack-16">
            <h2>What you will be able to do</h2>
            <p className="outcome">{course.outcome}</p>
          </div>
          {books.length > 0 && (
            <div className="stack-16">
              <h2>Books we follow</h2>
              <ul className="books">
                {books.map((book, i) => (
                  <li key={book.title}>
                    <svg width="36" height="46" viewBox="0 0 36 46" aria-hidden="true">
                      <rect width="36" height="46" rx="3" fill={BOOK_COLORS[i % BOOK_COLORS.length]} />
                      <rect x="5" width="2" height="46" fill="#ffffff" opacity=".5" />
                      <rect x="12" y="10" width="18" height="12" fill="#ffffff" />
                    </svg>
                    <div>
                      <div lang="ja">{book.title}</div>
                      {book.english && <div className="muted">{book.english}</div>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {course.teacher_name && (
            <div className="teacher">
              <h2>Your teacher</h2>
              <p className="teacher-name">
                {course.teacher_name}
                {course.teacher_name_ja && <><br /><span lang="ja">{course.teacher_name_ja}</span></>}
              </p>
              {course.teacher_note && <p>{course.teacher_note}</p>}
            </div>
          )}
          {voice && <div className="on-white"><VoiceCard voice={voice} /></div>}
        </div>

        <aside className="facts">
          <div>
            <div className="muted">Course fee</div>
            <div className="facts-fee">{formatFee(course.fee_inr)}</div>
          </div>
          <dl>
            <div><dt>Days</dt><dd>{course.days}</dd>{course.days_note && <dd className="note">{course.days_note}</dd>}</div>
            <div><dt>Time</dt><dd>{timeIST(course)}</dd><dd className="note">{timeJST(course)}</dd></div>
            <div><dt>Classes begin</dt><dd>{formatDate(course.start_date)}</dd></div>
            <div><dt>Ends (tentative)</dt><dd>{course.ends}</dd></div>
            <div><dt>You should have</dt><dd>{course.requirement}</dd></div>
          </dl>
          {course.registration_open ? (
            <div className="facts-action">
              <Link className="button" href={registerPath(course)}>Register for {level}</Link>
              <p>First two classes free</p>
            </div>
          ) : (
            <div className="facts-action">
              <p><strong>Registration for {level} is closed.</strong></p>
              <a className="button outline" href={WHATSAPP_URL}>Ask about the next batch</a>
            </div>
          )}
        </aside>
      </section>

      <FreeClassesBanner courses={courses} />
    </>
  );
}
