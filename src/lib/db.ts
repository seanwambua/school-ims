
import { Pool } from 'pg';

// This file is now effectively replaced by `src/lib/prisma.ts`
// The pg Pool setup might still be useful if you need to run raw SQL queries
// outside of Prisma's scope or for direct access in specific scenarios.
// However, for typical CRUD and data interactions, Prisma Client is preferred.

let pool: Pool | undefined;

function getPool() {
  if (process.env.DATABASE_URL && !pool) { // Check if DATABASE_URL is set
    console.warn(
      "Legacy pg Pool is being initialized. Prefer using Prisma Client from '@lib/prisma'."
    );
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
    });

    pool.on('error', (err) => {
      console.error('Unexpected error on idle PostgreSQL client (legacy pool)', err);
    });
  }
  return pool;
}

export async function query(text: string, params?: any[]) {
  const currentPool = getPool();
  if (!currentPool) {
    throw new Error("Legacy pg Pool is not initialized. Ensure DATABASE_URL is set and consider migrating to Prisma Client.");
  }
  const start = Date.now();
  const client = await currentPool.connect();
  try {
    const res = await client.query(text, params);
    const duration = Date.now() - start;
    // console.log('executed legacy query', { text, duration, rows: res.rowCount });
    return res;
  } finally {
    client.release();
  }
}

export async function getClient() {
  const currentPool = getPool();
   if (!currentPool) {
    throw new Error("Legacy pg Pool is not initialized. Ensure DATABASE_URL is set and consider migrating to Prisma Client.");
  }
  const client = await currentPool.connect();
  return client;
}

console.log("Legacy PostgreSQL (pg) database utility initialized. Prisma is now the primary ORM. Schema is managed by `prisma migrate`.");
