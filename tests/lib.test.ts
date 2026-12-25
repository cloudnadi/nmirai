import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextStart, parseBooks, slugify, timeIST, timeJST, todayIST, type Course } from '../lib/courses.ts';
import { toCsv } from '../lib/csv.ts';
import { strictSsl } from '../lib/database-url.ts';
import { emailConfig, renderEmail } from '../lib/email.ts';
import { SESSION_SECONDS, adminConfig, configProblems, createToken, passwordMatches, tokenIsValid } from '../lib/session.ts';
import { parseContact, parseCourse, parseEmail, parseRegistration } from '../lib/validation.ts';

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

test('times show in both zones, naming am and pm once when they match', () => {
  const morning = { start_time: '07:00', end_time: '09:00' };
  assert.equal(timeIST(morning), '7:00 – 9:00am IST');
  assert.equal(timeJST(morning), '10:30am – 12:30pm JST');
  const evening = { start_time: '17:30', end_time: '19:30' };
  assert.equal(timeIST(evening), '5:30 – 7:30pm IST');
  assert.equal(timeJST(evening), '9:00 – 11:00pm JST');
  assert.equal(timeJST({ start_time: '19:00', end_time: '21:00' }), '10:30pm – 12:30am JST');
});

test('the next start skips past dates and closed courses', () => {
  const course = (start_date: string, registration_open = true) => ({ start_date, registration_open }) as Course;
  const courses = [course('2027-01-07'), course('2027-01-06', false), course('2027-01-08')];
  assert.equal(nextStart(courses, '2027-01-01'), '2027-01-07');
  assert.equal(nextStart(courses, '2027-01-08'), '2027-01-08');
  assert.equal(nextStart(courses, '2027-02-01'), null);
  assert.equal(todayIST(new Date('2027-01-05T19:00:00Z')), '2027-01-06');
});

test('course names become page addresses, and books are read line by line', () => {
  assert.equal(slugify('Spoken Japanese (Weekend)'), 'spoken-japanese-weekend');
  assert.equal(slugify('N1'), 'n1');
  assert.equal(slugify('会話'), '');
  assert.deepEqual(parseBooks('TRY N2\r\n\n漢字マスター N5 | Kanji Master N5'), [
    { title: 'TRY N2' },
    { title: '漢字マスター N5', english: 'Kanji Master N5' },
  ]);
});

const registration = {
  name: ' Asha ',
  age: '24',
  email: 'asha@example.com',
  phone: '+91 98765 43210',
  level: 'N5',
  goal: 'For career opportunities',
  source: 'Instagram',
};

test('a registration is trimmed and accepted', () => {
  const result = parseRegistration(form(registration));
  assert.ok(result.ok);
  assert.equal(result.data.name, 'Asha');
  assert.equal(result.data.age, 24);
  assert.equal(result.data.message, '');
});

test('a registration reports every wrong field', () => {
  const result = parseRegistration(form({ name: '', age: 'ten', email: 'asha', phone: '9876543210', level: '' }));
  assert.ok(!result.ok);
  assert.deepEqual(Object.keys(result.errors).sort(), ['age', 'email', 'goal', 'level', 'name', 'phone', 'source']);
});

test('the contact form takes an email address or a phone number', () => {
  const base = { name: 'Asha', message: 'Hello' };
  assert.ok(parseContact(form({ ...base, contact: 'asha@example.com' })).ok);
  assert.ok(parseContact(form({ ...base, contact: '+91 98765 43210' })).ok);
  assert.ok(!parseContact(form({ ...base, contact: 'call me' })).ok);
});

test('a course needs a real date, whole rupees and an end after its start', () => {
  const base = {
    level: 'N1', position: '5',
    fee_inr: '25,000', format: 'Online', requirement: 'None', days: 'Mon', start_time: '07:00', end_time: '09:00',
    start_date: '2027-01-06', ends: 'June 2027', summary: 'Short', outcome: 'Long',
  };
  const good = parseCourse(form(base));
  assert.ok(good.ok);
  assert.equal(good.data.fee_inr, 25000);
  assert.equal(good.data.registration_open, false);
  const bad = parseCourse(form({ ...base, fee_inr: '250.50', start_date: '2027-02-30', end_time: '06:00' }));
  assert.ok(!bad.ok);
  assert.deepEqual(Object.keys(bad.errors).sort(), ['end_time', 'fee_inr', 'start_date']);
});

const config = { password: 'correct horse battery', secret: 's'.repeat(32) };

test('admin stays shut without a long enough password and secret', () => {
  assert.equal(adminConfig({}), null);
  assert.equal(adminConfig({ ADMIN_PASSWORD: 'short', SESSION_SECRET: config.secret }), null);
  assert.equal(adminConfig({ ADMIN_PASSWORD: config.password, SESSION_SECRET: 'short' }), null);
  assert.deepEqual(adminConfig({ ADMIN_PASSWORD: config.password, SESSION_SECRET: config.secret }), config);
  assert.ok(passwordMatches(config.password, config));
  assert.ok(!passwordMatches('wrong', config));
});

test('setup problems say whether a value is missing or too short', () => {
  assert.deepEqual(configProblems({ ADMIN_PASSWORD: 'short' }), [
    { name: 'ADMIN_PASSWORD', minimum: 12, problem: 'short' },
    { name: 'SESSION_SECRET', minimum: 32, problem: 'missing' },
  ]);
  assert.deepEqual(configProblems({ ADMIN_PASSWORD: config.password, SESSION_SECRET: config.secret }), []);
});

test('sessions expire, resist tampering and end when the password changes', () => {
  const now = Date.UTC(2027, 0, 1);
  const token = createToken(config, now);
  assert.ok(tokenIsValid(token, config, now));
  assert.ok(!tokenIsValid(token, config, now + SESSION_SECONDS * 1000 + 1));
  assert.ok(!tokenIsValid(token.replace(/^\d+/, '9999999999'), config, now));
  assert.ok(!tokenIsValid(token, { ...config, password: 'a different password' }, now));
  assert.ok(!tokenIsValid(undefined, config, now));
});

test('CSV cells are quoted, and cannot run as formulas', () => {
  assert.equal(toCsv([['a,b', 'say "hi"', '=1+1', '+91 98765']]), '\uFEFF"a,b","say ""hi""",\'=1+1,\'+91 98765\r\n');
});

test('emails escape what people type, link addresses, and carry a way to stop', () => {
  const mail = { kind: 'offer' as const, subject: 'Hi {name}', body: 'Dear {name},\n\nSee https://www.nmirai.com/register. <b>Now</b>' };
  const { subject, html, text } = renderEmail(mail, '<i>$&', 'https://x.test/unsubscribe/1');
  assert.equal(subject, 'Hi <i>$&');
  assert.match(html, /Dear &lt;i&gt;\$&amp;,/);
  assert.match(html, /<a href="https:\/\/www\.nmirai\.com\/register"[^>]*>https:\/\/www\.nmirai\.com\/register<\/a>\. &lt;b&gt;/);
  for (const part of [html, text]) assert.ok(part.includes('https://x.test/unsubscribe/1'));
});

test('sending stays off until it is set up', () => {
  assert.equal(emailConfig({}), null);
  assert.equal(emailConfig({ RESEND_API_KEY: 'k', EMAIL_FROM: 'NMirai' }), null);
  assert.equal(emailConfig({ RESEND_API_KEY: 'k', EMAIL_FROM: 'NMirai <a@b.co>' })?.from, 'NMirai <a@b.co>');
});

test('an email needs a type, subject, message and a real course', () => {
  const bad = parseEmail(form({ kind: 'spam', level: 'N9', status: 'x' }), ['N5']);
  assert.deepEqual(bad.ok ? [] : Object.keys(bad.errors).sort(), ['body', 'kind', 'level', 'status', 'subject']);
  const good = parseEmail(form({ kind: 'notice', subject: 'Exam\r\nBcc: x', body: 'Hi', level: 'N5', status: '' }), ['N5']);
  assert.equal(good.ok && good.data.subject, 'Exam Bcc: x');
});

test('the database address always asks for a full certificate check', () => {
  assert.equal(strictSsl('postgres://a:b@h/d?sslmode=require&channel_binding=require'), 'postgres://a:b@h/d?sslmode=verify-full&channel_binding=require');
  assert.equal(strictSsl('postgres://a:b@localhost/d'), 'postgres://a:b@localhost/d');
  assert.equal(strictSsl(undefined), undefined);
});
