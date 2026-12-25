import 'server-only';
import { cache } from 'react';
import courseDefaults from '@/content/courses.json';
import voiceDefaults from '@/content/voices.json';
import { LEVELS, type Course, type Voice } from './courses.ts';
import { hasDatabase, query } from './db.ts';

const byLevel = (a: Course, b: Course) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level);

// Without a database (a first deploy, or a preview) the site shows its starting content.
export const getCourses = cache(async (): Promise<Course[]> => {
  if (!hasDatabase()) return courseDefaults as Course[];
  const rows = await query<Course>(
    `SELECT level, fee_inr, format, requirement, days, days_note, start_time, end_time,
            start_date::text AS start_date, ends, summary, outcome,
            teacher_name, teacher_name_ja, teacher_note, registration_open
     FROM courses`,
  );
  return rows.sort(byLevel);
});

export const getPublishedVoices = cache(async (): Promise<Voice[]> => {
  if (!hasDatabase()) {
    return voiceDefaults.map((v, i) => ({ ...v, id: i + 1, published: true }) as Voice);
  }
  return query<Voice>(
    `SELECT id, name, level, batch, quote, featured, published
     FROM voices WHERE published ORDER BY position, id`,
  );
});
