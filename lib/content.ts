import 'server-only';
import { cache } from 'react';
import courseDefaults from '@/content/courses.json';
import voiceDefaults from '@/content/voices.json';
import { type Course, type Voice } from './courses.ts';
import { hasDatabase, query } from './db.ts';

// Without a database (a first deploy, or a preview) the site shows its starting content.
export const getAllCourses = cache(async (): Promise<Course[]> => {
  if (!hasDatabase()) return courseDefaults;
  return query<Course>(
    `SELECT level, slug, position, published, fee_inr, format, requirement, days, days_note, start_time, end_time,
            start_date::text AS start_date, ends, summary, outcome, guide, books,
            teacher_name, teacher_name_ja, teacher_note, registration_open
     FROM courses ORDER BY position, level`,
  );
});

/** The courses visitors can see. */
export const getCourses = async () => (await getAllCourses()).filter((course) => course.published);

export const getPublishedVoices = cache(async (): Promise<Voice[]> => {
  if (!hasDatabase()) {
    return voiceDefaults.map((v, i) => ({ ...v, id: i + 1, published: true }) as Voice);
  }
  return query<Voice>(
    `SELECT id, name, level, batch, quote, featured, published
     FROM voices WHERE published ORDER BY position, id`,
  );
});
