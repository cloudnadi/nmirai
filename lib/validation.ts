import { type Course, type Voice } from './courses.ts';
import { isKind, type Kind } from './email.ts';

export type Errors = Record<string, string>;
export type Parsed<T> = { ok: true; data: T } | { ok: false; errors: Errors };

export const GOALS = [
  'To prepare for studies in Japan',
  'For career opportunities',
  'To make daily life in Japan easier',
  'To qualify for JLPT, JFT, NAT',
  'For travel or cultural interest',
  'As a hobby or personal interest',
] as const;

export const SOURCES = [
  'Referral from a friend or family member',
  'Earlier student',
  'LinkedIn',
  'Instagram',
  'WMF',
  'Other',
] as const;

export const STATUSES = {
  new: 'New',
  contacted: 'Contacted',
  trial: 'In free classes',
  enrolled: 'Enrolled',
  closed: 'Closed',
} as const;
export type Status = keyof typeof STATUSES;
export const isStatus = (value: unknown): value is Status =>
  typeof value === 'string' && Object.hasOwn(STATUSES, value);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+[\d\s().-]+$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function isPhone(value: string) {
  const digits = value.replace(/\D/g, '').length;
  return PHONE.test(value) && digits >= 8 && digits <= 15;
}

/** Collects one error per field, so the form can show them all at once. */
class Reader {
  errors: Errors = {};
  private form: FormData;

  constructor(form: FormData) {
    this.form = form;
  }

  text(name: string, max: number, missing?: string) {
    const raw = this.form.get(name);
    const value = typeof raw === 'string' ? raw.replaceAll('\0', '').trim() : '';
    if (!value && missing) this.errors[name] = missing;
    else if (value.length > max) this.errors[name] = `Please keep this under ${max} characters.`;
    return value;
  }

  email(name: string) {
    const value = this.text(name, 254, 'Enter your email address.');
    if (!this.errors[name] && !EMAIL.test(value)) {
      this.errors[name] = 'Enter a full email address, like name@example.com.';
    }
    return value;
  }

  phone(name: string) {
    const value = this.text(name, 30, 'Enter your WhatsApp number.');
    if (!this.errors[name] && !isPhone(value)) {
      this.errors[name] = 'Enter the number with its country code, like +91 98765 43210.';
    }
    return value;
  }

  choice(name: string, options: readonly string[]) {
    const value = this.text(name, 100);
    if (!options.includes(value)) this.errors[name] = 'Choose one.';
    return value;
  }

  time(name: string) {
    const value = this.text(name, 5, 'Enter a time.');
    if (!this.errors[name] && !TIME.test(value)) this.errors[name] = 'Enter a valid time.';
    return value;
  }

  checked(name: string) {
    return this.form.get(name) === 'on';
  }

  done<T>(data: T): Parsed<T> {
    return Object.keys(this.errors).length ? { ok: false, errors: this.errors } : { ok: true, data };
  }
}

export type RegistrationInput = {
  level: string;
  goal: string;
  source: string;
  name: string;
  age: number;
  phone: string;
  email: string;
  message: string;
  offers_ok: boolean;
};

export function parseRegistration(form: FormData): Parsed<RegistrationInput> {
  const r = new Reader(form);
  const age = r.text('age', 3, 'Enter your age.');
  if (!r.errors.age && !(/^\d+$/.test(age) && Number(age) >= 3 && Number(age) <= 120)) {
    r.errors.age = 'Enter your age in years.';
  }
  return r.done({
    level: r.text('level', 40, 'Choose a course.'),
    goal: r.choice('goal', GOALS),
    source: r.choice('source', SOURCES),
    name: r.text('name', 100, 'Enter your name.'),
    age: Number(age),
    phone: r.phone('phone'),
    email: r.email('email'),
    message: r.text('message', 2000),
    offers_ok: r.checked('offers_ok'),
  });
}

export type ContactInput = { name: string; contact: string; message: string };

export function parseContact(form: FormData): Parsed<ContactInput> {
  const r = new Reader(form);
  const contact = r.text('contact', 254, 'Enter your WhatsApp number or email.');
  if (!r.errors.contact && !EMAIL.test(contact) && !isPhone(contact)) {
    r.errors.contact = 'Enter an email address, or a number with its country code, like +91 98765 43210.';
  }
  return r.done({
    name: r.text('name', 100, 'Enter your name.'),
    contact,
    message: r.text('message', 4000, 'Write your question.'),
  });
}

export function parseCourse(form: FormData): Parsed<Omit<Course, 'slug'>> {
  const r = new Reader(form);
  const fee = r.text('fee_inr', 9, 'Enter the fee.').replace(/[,\s]/g, '');
  if (!r.errors.fee_inr && !/^\d+$/.test(fee)) r.errors.fee_inr = 'Enter the fee in whole rupees.';
  const order = r.text('position', 4, 'Enter a number.');
  if (!r.errors.position && !/^\d+$/.test(order)) r.errors.position = 'Enter a whole number.';
  const data = {
    level: r.text('level', 40, 'Enter the course name.'),
    position: Number(order),
    published: r.checked('published'),
    guide: r.text('guide', 100),
    books: r.text('books', 2000).replaceAll('\r\n', '\n'),
    fee_inr: Number(fee),
    format: r.text('format', 100, 'Enter the format.'),
    requirement: r.text('requirement', 100, 'Enter what students should have.'),
    days: r.text('days', 60, 'Enter the days.'),
    days_note: r.text('days_note', 60),
    start_time: r.time('start_time'),
    end_time: r.time('end_time'),
    start_date: r.text('start_date', 10, 'Choose the first class date.'),
    ends: r.text('ends', 40, 'Enter when the course ends.'),
    summary: r.text('summary', 200, 'Enter a short description.'),
    outcome: r.text('outcome', 1500, 'Enter what students will be able to do.'),
    teacher_name: r.text('teacher_name', 100),
    teacher_name_ja: r.text('teacher_name_ja', 100),
    teacher_note: r.text('teacher_note', 300),
    registration_open: r.checked('registration_open'),
  };
  if (!r.errors.start_time && !r.errors.end_time && data.end_time <= data.start_time) {
    r.errors.end_time = 'The end must be after the start.';
  }
  if (!r.errors.start_date && !isDate(data.start_date)) r.errors.start_date = 'Enter a valid date.';
  return r.done(data);
}

export type EmailInput = { kind: Kind; subject: string; body: string; level: string; status: Status | '' };

export function parseEmail(form: FormData, courses: string[]): Parsed<EmailInput> {
  const r = new Reader(form);
  const kind = form.get('kind');
  if (!isKind(kind)) r.errors.kind = 'Choose one.';
  const level = r.text('level', 40);
  if (level && !courses.includes(level)) r.errors.level = 'Choose a course.';
  const status = r.text('status', 20);
  if (status && !isStatus(status)) r.errors.status = 'Choose a status.';
  return r.done({
    kind: kind as Kind,
    level,
    status: status as Status | '',
    // One line, because it becomes an email header.
    subject: r.text('subject', 150, 'Enter a subject.').replace(/\s+/g, ' '),
    body: r.text('body', 10_000, 'Write the message.').replaceAll('\r\n', '\n'),
  });
}

export function parseAddress(form: FormData): Parsed<string> {
  const r = new Reader(form);
  return r.done(r.email('address'));
}

export function isDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function parseVoice(form: FormData, courses: string[]): Parsed<Omit<Voice, 'id'>> {
  const r = new Reader(form);
  const level = r.text('level', 40);
  if (level && !courses.includes(level)) r.errors.level = 'Choose a course.';
  return r.done({
    name: r.text('name', 100, 'Enter the student’s name.'),
    level: level || null,
    batch: r.text('batch', 60),
    quote: r.text('quote', 600, 'Enter what the student said.'),
    featured: r.checked('featured'),
    published: r.checked('published'),
  });
}
