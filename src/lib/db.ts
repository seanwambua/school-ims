
import { Pool } from 'pg';

let pool: Pool | undefined;

function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL environment variable is not set.");
    }

    pool = new Pool({
      connectionString,
      // Neon recommends SSL for all connections.
      // For local development without SSL, you might adjust this,
      // but for Neon, 'require' is typical.
      ssl: {
        rejectUnauthorized: false, // Adjust this based on your Neon project's SSL settings
      },
    });

    pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
      // You might want to re-initialize the pool or exit the process
      // depending on your error handling strategy.
      // For now, we'll just log it.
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
    console.log('executed query', { text, duration, rows: res.rowCount });
    return res;
  } finally {
    client.release();
  }
}

// Example of getting a client for transactions
export async function getClient() {
  const client = await getPool().connect();
  return client;
}

// You can also export the pool directly if needed, though it's often better
// to manage connections through utility functions like query and getClient.
// export const dbPool = getPool();

console.log("Database utility loaded. Connecting to PostgreSQL via Neon.");

// Simple test query to verify connection on module load (optional, for debugging)
// (async () => {
//   try {
//     const result = await query('SELECT NOW()');
//     console.log('Successfully connected to NeonDB. Current time from DB:', result.rows[0].now);
//   } catch (error) {
//     console.error('Failed to connect to NeonDB on initial test:', error);
//   }
// })();
