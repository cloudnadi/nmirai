export const LEVELS = ['N5', 'N4', 'N3', 'N2'] as const;
export type Level = (typeof LEVELS)[number];

export type Course = {
  level: Level;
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
  teacher_name: string;
  teacher_name_ja: string;
  teacher_note: string;
  registration_open: boolean;
};

export type Voice = {
  id: number;
  name: string;
  level: Level | null;
  batch: string;
  quote: string;
  featured: boolean;
  published: boolean;
};

export type Book = { title: string; english?: string };

export const BOOKS: Record<Level, Book[]> = {
  N5: [
    { title: 'みんなの日本語 初級I 第2版 本冊', english: 'Minna no Nihongo Elementary I, main textbook' },
    { title: 'みんなの日本語 初級I 第2版 書いて覚える文型練習帳', english: 'Minna no Nihongo Elementary I, sentence pattern workbook' },
    { title: '漢字マスター N5', english: 'Kanji Master N5' },
  ],
  N4: [
    { title: 'みんなの日本語 初級II 第2版 本冊', english: 'Minna no Nihongo Elementary II, main textbook' },
    { title: 'みんなの日本語 初級II 第2版 書いて覚える練習帳', english: 'Minna no Nihongo Elementary II, workbook' },
    { title: '漢字マスター N4', english: 'Kanji Master N4' },
  ],
  N3: [
    { title: 'みんなの日本語 中級I 本冊', english: 'Minna no Nihongo Intermediate I, main textbook' },
    { title: 'JLPT 文法 N3 ポイント&プラクティス', english: 'JLPT Grammar N3, Point & Practice' },
    { title: '漢字マスター N3', english: 'Kanji Master N3' },
  ],
  N2: [
    { title: 'TRY N2' },
    { title: 'タスクベースで学ぶ日本語 中級3', english: 'Task-Based Learning Japanese, Intermediate 3' },
  ],
};

export const isLevel = (value: unknown): value is Level => LEVELS.includes(value as Level);

export const coursePath = (level: Level) => `/course-details/${level.toLowerCase()}`;
export const registerPath = (level?: Level) => (level ? `/register?level=${level}` : '/register');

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
