// Applies db/*.sql in order, once each, then loads the starting content on a new database.
// Runs before every build. With no database configured it does nothing, so the site still builds.
import { readFile, readdir } from 'node:fs/promises';
import pg from 'pg';
import { strictSsl } from '../lib/database-url.ts';

const url = strictSsl(process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL);
if (!url) {
  console.warn('DATABASE_URL is not set: skipping migrations. Forms and admin will be unavailable.');
  process.exit(0);
}

const root = new URL('../', import.meta.url);
const readJson = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));

async function insert(client, table, row) {
  const keys = Object.keys(row);
  const slots = keys.map((_, i) => `$${i + 1}`);
  await client.query(
    `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${slots.join(', ')})`,
    Object.values(row),
  );
}

async function seed(client) {
  for (const course of await readJson('content/courses.json')) await insert(client, 'courses', course);
  for (const [position, voice] of (await readJson('content/voices.json')).entries()) {
    await insert(client, 'voices', { ...voice, position });
  }
}

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query('BEGIN');
  await client.query('SELECT pg_advisory_xact_lock(724401)');
  await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)');
  const { rows } = await client.query('SELECT name FROM schema_migrations');
  const applied = new Set(rows.map((r) => r.name));
  const files = (await readdir(new URL('db/', root))).filter((f) => f.endsWith('.sql')).sort();
  let isNew = false;
  for (const file of files) {
    if (applied.has(file)) continue;
    await client.query(await readFile(new URL(`db/${file}`, root), 'utf8'));
    if (file === '001_init.sql') isNew = true;
    await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
    console.log(`Applied ${file}`);
  }
  // Last, because the content uses columns that later migrations add.
  if (isNew) await seed(client);
  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  await client.end();
}
