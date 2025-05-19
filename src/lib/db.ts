
import { Pool } from 'pg';

let pool: Pool | undefined;

function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL environment variable is not set. Please ensure it is configured in your .env file.");
    }

    pool = new Pool({
      connectionString,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
      // For local development without SSL, you might omit the ssl part or set it to false.
      // For NeonDB, sslmode=require is often part of the connection string.
    });

    pool.on('error', (err) => {
      console.error('Unexpected error on idle PostgreSQL client', err);
      // Consider re-initializing the pool or exiting the process
    });
  }
  return pool;
}

// Function to execute a query
export async function query(text: string, params?: any[]) {
  const start = Date.now();
  const client = await getPool().connect();
  try {
    const res = await client.query(text, params);
    const duration = Date.now() - start;
    // console.log('executed query', { text, duration, rows: res.rowCount }); // Optional: for debugging
    return res;
  } finally {
    client.release();
  }
}

// Function to get a client for transactions
export async function getClient() {
  const client = await getPool().connect();
  return client;
}

/*
Database schema is now managed by `node-pg-migrate`.
To create or update the schema, use the migration scripts:
- npm run migrate:create <migration_name>
- npm run migrate:up
- npm run migrate:down <migration_file_number>
*/

console.log("Database utility initialized for PostgreSQL (NeonDB). Ensure DATABASE_URL is set. Schema is managed by migrations.");
