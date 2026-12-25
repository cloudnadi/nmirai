export type Course = {
  /** The course name, such as N5. */
  level: string;
  /** The last part of the page address. Set once, so links keep working. */
  slug: string;
  /** Courses show in this order. */
  position: number;
  published: boolean;
  fee_inr: number;
  format: string;
  requirement: string;
  days: string;
  days_note: string;
  /** HH:MM in IST. JST is always derived, so the two can't disagree. */
  start_time: string;
  end_time: string;
  /** YYYY-MM-DD */
  start_date: string;
  ends: string;
  summary: string;
  outcome: string;
  /** Who the course suits, in a student's words. */
  guide: string;
  books: string;
  teacher_name: string;
  teacher_name_ja: string;
  teacher_note: string;
  registration_open: boolean;
};

export type Voice = {
  id: number;
  name: string;
  level: string | null;
  batch: string;
  quote: string;
  featured: boolean;
  published: boolean;
};

export type Book = { title: string; english?: string };

/** Books are kept as text, one per line: "title | English title". */
export const parseBooks = (text: string): Book[] =>
  text
    .split('\n')
    .map((line) => line.split('|').map((part) => part.trim()))
    .flatMap(([title, english]) => (title ? [{ title, ...(english && { english }) }] : []));

/** The page address for a new course: "Spoken Japanese" becomes "spoken-japanese". */
export const slugify = (name: string) =>
  name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const isJlpt = (name: string) => /^N[1-5]$/.test(name);

export const coursePath = (course: Pick<Course, 'slug'>) => `/course-details/${course.slug}`;
export const registerPath = (course?: Pick<Course, 'slug'>) => (course ? `/register?course=${course.slug}` : '/register');

export const formatFee = (inr: number) => `INR ${inr.toLocaleString('en-IN')}`;

const JST_AHEAD_OF_IST = 3 * 60 + 30;

function clock(time: string, shift: number) {
  const [h = 0, m = 0] = time.split(':').map(Number);
  const total = (h * 60 + m + shift) % (24 * 60);
  const hour = Math.floor(total / 60);
  return {
    text: `${hour % 12 || 12}:${String(total % 60).padStart(2, '0')}`,
    half: hour < 12 ? 'am' : 'pm',
  };
}

function range(start: string, end: string, shift: number) {
  const a = clock(start, shift);
  const b = clock(end, shift);
  return `${a.text}${a.half === b.half ? '' : a.half} – ${b.text}${b.half}`;
}

export const timeIST = (c: Pick<Course, 'start_time' | 'end_time'>) =>
  `${range(c.start_time, c.end_time, 0)} IST`;
export const timeJST = (c: Pick<Course, 'start_time' | 'end_time'>) =>
  `${range(c.start_time, c.end_time, JST_AHEAD_OF_IST)} JST`;

export const formatDate = (iso: string, options?: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    ...(options ?? { year: 'numeric', month: 'long', day: 'numeric' }),
  });

/** Today in India, as YYYY-MM-DD. */
export const todayIST = (now = new Date()) => now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

/** The earliest start date still ahead among courses taking registrations. */
export function nextStart(courses: Course[], today = todayIST()): string | null {
  return (
    courses
      .filter((c) => c.registration_open && c.start_date >= today)
      .map((c) => c.start_date)
      .sort()[0] ?? null
  );
}

export const voiceSource = (v: Pick<Voice, 'level' | 'batch'>) =>
  v.level ? [v.level, v.batch].filter(Boolean).join(', ') : 'Former student';
