import 'server-only';
import { attachDatabasePool } from '@vercel/functions';
import pg from 'pg';
import { strictSsl } from './database-url.ts';

export const hasDatabase = () => Boolean(process.env.DATABASE_URL);

let pool: pg.Pool | undefined;

function getPool() {
  if (!pool) {
    pool = new pg.Pool({
      connectionString: strictSsl(process.env.DATABASE_URL),
      max: 5,
      idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 10_000,
    });
    pool.on('error', (error) => console.error('Idle database connection failed', error));
    attachDatabasePool(pool);
  }
  return pool;
}

export async function query<T extends pg.QueryResultRow>(text: string, values: unknown[] = []): Promise<T[]> {
  return (await getPool().query<T>(text, values)).rows;
}
