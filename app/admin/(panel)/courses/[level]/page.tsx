import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionForm, Checkbox, Field } from '@/components/action-form';
import { requireAdmin } from '@/lib/auth';
import { getCourses } from '@/lib/content';
import { saveCourse } from '../../../actions';

export default async function EditCourse({ params }: { params: Promise<{ level: string }> }) {
  await requireAdmin();
  const level = (await params).level.toUpperCase();
  const c = (await getCourses()).find((course) => course.level === level) ?? notFound();
  return (
    <div className="stack-24 narrow">
      <Link href="/admin/courses">All courses</Link>
      <h1>Edit {c.level}</h1>
      <div className="form-card">
        <ActionForm action={saveCourse.bind(null, c.level)} submit="Save changes" pending="Saving…">
          <Checkbox name="registration_open" label="Taking registrations" defaultChecked={c.registration_open} />
          <Field name="fee_inr" label="Fee in rupees" inputMode="numeric" defaultValue={c.fee_inr} />
          <div className="field-pair">
            <Field name="days" label="Days" hint="Like Mon, Thu, Fri" defaultValue={c.days} />
            <Field name="days_note" label="Note under the days" hint="Like 3 classes a week" defaultValue={c.days_note} optional />
          </div>
          <div className="field-pair">
            <Field name="start_time" label="Starts (IST)" type="time" defaultValue={c.start_time} />
            <Field name="end_time" label="Ends (IST)" type="time" defaultValue={c.end_time} />
          </div>
          <p className="hint">The website works out the Japan time from these.</p>
          <div className="field-pair">
            <Field name="start_date" label="First class" type="date" defaultValue={c.start_date} />
            <Field name="ends" label="Course ends" hint="Like June 2027" defaultValue={c.ends} />
          </div>
          <Field name="format" label="Format" defaultValue={c.format} />
          <Field name="requirement" label="Students should have" defaultValue={c.requirement} />
          <Field name="summary" label="Short description on the homepage" rows={2} defaultValue={c.summary} />
          <Field name="outcome" label="What students will be able to do" rows={6} defaultValue={c.outcome} />
          <div className="field-pair">
            <Field name="teacher_name" label="Teacher" defaultValue={c.teacher_name} optional />
            <Field name="teacher_name_ja" label="Teacher in Japanese" defaultValue={c.teacher_name_ja} optional />
          </div>
          <Field name="teacher_note" label="About the teacher" rows={2} defaultValue={c.teacher_note} optional />
        </ActionForm>
      </div>
    </div>
  );
}
