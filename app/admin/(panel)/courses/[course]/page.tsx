import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionForm, Checkbox, Field } from '@/components/action-form';
import { ConfirmButton } from '@/components/confirm-button';
import { requireAdmin } from '@/lib/auth';
import { getAllCourses } from '@/lib/content';
import { countRegistrations } from '@/lib/registrations';
import { deleteCourse, saveCourse } from '../../../actions';

export default async function EditCourse({ params }: { params: Promise<{ course: string }> }) {
  await requireAdmin();
  const { course: slug } = await params;
  const courses = await getAllCourses();
  const c = slug === 'new' ? null : (courses.find((course) => course.slug === slug) ?? notFound());
  const registrations = c ? await countRegistrations({ level: c.level }) : 0;
  const last = Math.max(0, ...courses.map((course) => course.position));
  return (
    <div className="stack-24 narrow">
      <Link href="/admin/courses">All courses</Link>
      <h1>{c ? `Edit ${c.level}` : 'Add a course'}</h1>
      <div className="form-card">
        <ActionForm
          action={saveCourse.bind(null, c?.slug ?? null)}
          submit={c ? 'Save changes' : 'Add course'}
          pending="Saving…"
        >
          <Checkbox name="published" label="Show on the website" defaultChecked={c?.published ?? true} />
          <Checkbox name="registration_open" label="Taking registrations" defaultChecked={c?.registration_open ?? true} />
          <div className="field-pair">
            <Field name="level" label="Course name" hint="Like N1 or Spoken Japanese" defaultValue={c?.level} />
            <Field
              name="position"
              label="Order on the website"
              hint="1 shows first"
              inputMode="numeric"
              defaultValue={c?.position ?? last + 1}
            />
          </div>
          <Field name="fee_inr" label="Fee in rupees" inputMode="numeric" defaultValue={c?.fee_inr} />
          <div className="field-pair">
            <Field name="days" label="Days" hint="Like Mon, Thu, Fri" defaultValue={c?.days} />
            <Field name="days_note" label="Note under the days" hint="Like 3 classes a week" defaultValue={c?.days_note} optional />
          </div>
          <div className="field-pair">
            <Field name="start_time" label="Starts (IST)" type="time" defaultValue={c?.start_time} />
            <Field name="end_time" label="Ends (IST)" type="time" defaultValue={c?.end_time} />
          </div>
          <p className="hint">The website works out the Japan time from these.</p>
          <div className="field-pair">
            <Field name="start_date" label="First class" type="date" defaultValue={c?.start_date} />
            <Field name="ends" label="Course ends" hint="Like June 2027" defaultValue={c?.ends} />
          </div>
          <Field name="format" label="Format" hint="Like Online classes" defaultValue={c?.format} />
          <Field name="requirement" label="Students should have" hint="Like JLPT N4, or Open to all" defaultValue={c?.requirement} />
          <Field
            name="guide"
            label="Who it suits, in a student’s words"
            hint="Shows under “Which one is yours?”, like I have passed N4"
            defaultValue={c?.guide}
            optional
          />
          <Field name="summary" label="Short description on the homepage" rows={2} defaultValue={c?.summary} />
          <Field name="outcome" label="What students will be able to do" rows={6} defaultValue={c?.outcome} />
          <Field
            name="books"
            label="Books"
            hint="One on each line. To add an English title, put | before it."
            rows={4}
            defaultValue={c?.books}
            optional
          />
          <div className="field-pair">
            <Field name="teacher_name" label="Teacher" defaultValue={c?.teacher_name} optional />
            <Field name="teacher_name_ja" label="Teacher in Japanese" defaultValue={c?.teacher_name_ja} optional />
          </div>
          <Field name="teacher_note" label="About the teacher" rows={2} defaultValue={c?.teacher_note} optional />
        </ActionForm>
      </div>
      {c && registrations === 0 && (
        <ConfirmButton
          action={deleteCourse.bind(null, c.slug)}
          label="Delete this course"
          question={`Delete ${c.level}? This can’t be undone.`}
        />
      )}
      {registrations > 0 && (
        <p className="muted">This course has registrations, so it can’t be deleted. Untick “Show on the website” to hide it.</p>
      )}
    </div>
  );
}
