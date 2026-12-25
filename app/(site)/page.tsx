import Link from 'next/link';
import { HeroArt, VideoArt } from '@/components/art';
import { FreeClassesBanner } from '@/components/free-classes-banner';
import { VoiceCard } from '@/components/voice-card';
import { getCourses, getPublishedVoices } from '@/lib/content';
import { coursePath, formatDate, formatFee, nextStart, registerPath, timeIST } from '@/lib/courses';
import { VIDEO_URL } from '@/lib/site';

export const revalidate = 3600;

export default async function Home() {
  const [courses, voices] = await Promise.all([getCourses(), getPublishedVoices()]);
  const start = nextStart(courses);
  const featured = voices.filter((v) => v.featured);
  return (
    <>
      <section className="navy hero">
        <div className="wrap">
          <div className="hero-copy">
            <h1>Have you ever imagined a future in Japan?</h1>
            <p>
              Learn Japanese online with confidence, prepare for the JLPT, and take a step closer to your dream career
              in Japan.
            </p>
            <div className="actions">
              <Link className="button" href={registerPath()}>Try two classes free</Link>
              <Link className="button ghost" href="/course-details">Compare courses</Link>
            </div>
            {start && <p className="hero-date">Next classes begin {formatDate(start)}</p>}
          </div>
          <div className="hero-picture"><HeroArt /></div>
        </div>
      </section>

      <section className="wrap section stack">
        <h2>Get on at your level</h2>
        <div className="line">
          {courses.map((course) => (
            <Link key={course.level} href={coursePath(course.level)} className="station">
              <span aria-hidden="true" className="track" />
              <strong>{course.level}</strong>
              <span className="muted">{course.summary}</span>
              <span className="station-facts">
                {formatFee(course.fee_inr)}
                <br />
                {course.days}, {timeIST(course)}
              </span>
              <span className="link">See {course.level} course</span>
            </Link>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section className="pale">
          <div className="wrap section stack">
            <div className="heading-row">
              <h2>What our students say</h2>
              <Link href="/student-voice" className="strong-link">Read all student voices</Link>
            </div>
            <div className="grid cards-280">
              {featured.map((voice) => <VoiceCard key={voice.id} voice={voice} />)}
            </div>
          </div>
        </section>
      )}

      <section className="wrap section listen">
        <a href={VIDEO_URL} aria-label="Watch a listening practice video on YouTube"><VideoArt /></a>
        <div>
          <h2>Listen, learn and experience Japanese</h2>
          <p>
            Improve your listening skills and discover the beauty of the Japanese language through our listening
            practice videos.
          </p>
          <p>
            Founded in 2024, NMirai helps you build your Japanese language skills through online classes, designed to
            support your learning journey and JLPT preparation.
          </p>
        </div>
      </section>

      <FreeClassesBanner courses={courses} />
    </>
  );
}
