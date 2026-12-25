import type { MetadataRoute } from 'next';
import { LEVELS, coursePath } from '@/lib/courses';
import { SITE_URL } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/course-details', ...LEVELS.map(coursePath), '/student-voice', '/contact-us', '/register'].map(
    (path) => ({ url: `${SITE_URL}${path}` }),
  );
}
