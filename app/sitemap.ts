import type { MetadataRoute } from 'next';
import { getCourses } from '@/lib/content';
import { coursePath } from '@/lib/courses';
import { SITE_URL } from '@/lib/site';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const courses = await getCourses();
  return ['/', '/course-details', ...courses.map(coursePath), '/student-voice', '/contact-us', '/register'].map(
    (path) => ({ url: `${SITE_URL}${path}` }),
  );
}
