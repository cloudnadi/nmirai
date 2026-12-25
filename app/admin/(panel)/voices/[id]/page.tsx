import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionForm, Checkbox, Field } from '@/components/action-form';
import { ConfirmButton } from '@/components/confirm-button';
import { requireAdmin } from '@/lib/auth';
import { getAllCourses } from '@/lib/content';
import { type Voice } from '@/lib/courses';
import { query } from '@/lib/db';
import { positiveInt } from '@/lib/format';
import { deleteVoice, saveVoice } from '../../../actions';

async function find(param: string) {
  const id = positiveInt(param);
  const [voice] = id ? await query<Voice>('SELECT * FROM voices WHERE id = $1', [id]) : [];
  return voice ?? notFound();
}

export default async function EditVoice({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const voice = id === 'new' ? null : await find(id);
  const names = new Set((await getAllCourses()).map((c) => c.level));
  if (voice?.level) names.add(voice.level);
  return (
    <div className="stack-24 narrow">
      <Link href="/admin/voices">All student voices</Link>
      <h1>{voice ? `Edit ${voice.name}` : 'Add a student voice'}</h1>
      <div className="form-card">
        <ActionForm action={saveVoice.bind(null, voice?.id ?? null)} submit="Save" pending="Saving…">
          <Field name="name" label="Student’s name" defaultValue={voice?.name} />
          <div className="field-pair">
            <Field
              name="level"
              label="Course"
              defaultValue={voice?.level ?? ''}
              options={[{ value: '', label: 'Former student' }, ...[...names].map((name) => ({ value: name, label: name }))]}
              optional
            />
            <Field name="batch" label="Batch" hint="Like July 2025 batch" defaultValue={voice?.batch} optional />
          </div>
          <Field name="quote" label="What they said" rows={5} defaultValue={voice?.quote} />
          <Checkbox name="published" label="Show on the website" defaultChecked={voice?.published ?? true} />
          <Checkbox name="featured" label="Also show on the homepage" defaultChecked={voice?.featured ?? false} />
        </ActionForm>
      </div>
      {voice && (
        <ConfirmButton
          action={deleteVoice.bind(null, voice.id)}
          label="Delete this voice"
          question={`Delete what ${voice.name} said? This can’t be undone.`}
        />
      )}
    </div>
  );
}
