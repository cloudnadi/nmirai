import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { EmailForm } from '@/components/email-form';
import { requireAdmin } from '@/lib/auth';
import { getAllCourses } from '@/lib/content';
import { positiveInt } from '@/lib/format';
import { getEmail } from '@/lib/mailing';

export default async function EditEmail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = positiveInt((await params).id);
  const email = (id && (await getEmail(id))) || notFound();
  if (email.state !== 'draft') redirect(`/admin/emails/${email.id}`);
  const courses = await getAllCourses();
  return (
    <div className="stack-24 narrow">
      <Link href={`/admin/emails/${email.id}`}>Back to the preview</Link>
      <h1>Edit email</h1>
      <EmailForm email={email} courses={courses.map((c) => c.level)} />
    </div>
  );
}
