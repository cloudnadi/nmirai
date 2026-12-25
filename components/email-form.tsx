import type { Email } from '@/lib/mailing';
import { KINDS } from '@/lib/email';
import { STATUSES } from '@/lib/validation';
import { saveEmail } from '@/app/admin/actions';
import { ActionForm, Field } from './action-form';

type Props = { email?: Email; courses: string[] };

export function EmailForm({ email, courses }: Props) {
  return (
    <div className="form-card">
      <ActionForm action={saveEmail.bind(null, email?.id ?? null)} submit="Save and preview" pending="Saving…">
        <Field
          name="kind"
          label="What is it?"
          hint="Promotions only go to people who agreed to them."
          defaultValue={email?.kind ?? 'notice'}
          options={Object.entries(KINDS).map(([value, label]) => ({ value, label }))}
        />
        <div className="field-pair">
          <Field
            name="level"
            label="Course"
            defaultValue={email?.level}
            options={[{ value: '', label: 'Every course' }, ...courses.map((value) => ({ value, label: value }))]}
            optional
          />
          <Field
            name="status"
            label="Status"
            defaultValue={email?.status}
            options={[
              { value: '', label: 'Everyone except Closed' },
              ...Object.entries(STATUSES).map(([value, label]) => ({ value, label })),
            ]}
            optional
          />
        </div>
        <Field name="subject" label="Subject" defaultValue={email?.subject} />
        <Field
          name="body"
          label="Message"
          hint="Write {name} where the student’s name should go. Web addresses become links."
          rows={12}
          defaultValue={email?.body ?? 'Dear {name},\n\n'}
        />
      </ActionForm>
    </div>
  );
}
