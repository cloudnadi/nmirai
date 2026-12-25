import type { Metadata } from 'next';
import { FreeClassesBanner } from '@/components/free-classes-banner';
import { VoiceFilter } from '@/components/voice-filter';
import { getCourses, getPublishedVoices } from '@/lib/content';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Student voice',
  description: 'What NMirai students say about their Japanese classes.',
};

export default async function StudentVoice() {
  const [courses, voices] = await Promise.all([getCourses(), getPublishedVoices()]);
  return (
    <>
      <section className="navy">
        <div className="wrap page-head">
          <h1>Student voice</h1>
          <figure className="lead-voice">
            <blockquote>
              Your step-by-step approach and practice sessions gave me the confidence I needed to succeed.
            </blockquote>
            <figcaption>Charu Ajeesh, N4, December 2026 batch</figcaption>
          </figure>
        </div>
      </section>
      <section className="pale">
        <div className="wrap section stack">
          <h2>Hear it from your level</h2>
          <VoiceFilter voices={voices} courses={courses.map((c) => c.level)} />
        </div>
      </section>
      <FreeClassesBanner courses={courses} />
    </>
  );
}
