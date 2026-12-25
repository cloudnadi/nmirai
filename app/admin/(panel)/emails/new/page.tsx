import Link from 'next/link';
import { EmailForm } from '@/components/email-form';
import { requireAdmin } from '@/lib/auth';
import { getAllCourses } from '@/lib/content';

export default async function NewEmail() {
  await requireAdmin();
  const courses = await getAllCourses();
  return (
    <div className="stack-24 narrow">
      <Link href="/admin/emails">All emails</Link>
      <h1>Write an email</h1>
      <EmailForm courses={courses.map((c) => c.level)} />
    </div>
  );
}
