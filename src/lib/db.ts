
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
      ssl: {
        rejectUnauthorized: false, // Adjust for production based on Neon's SSL/TLS requirements
      },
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
Example SQL Schema (Execute this in your NeonDB SQL Editor):

CREATE EXTENSION IF NOT EXISTS "uuid-ossp"; -- To generate UUIDs

CREATE TABLE IF NOT EXISTS inventory_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  unit TEXT NOT NULL,
  reorder_point INTEGER NOT NULL DEFAULT 0,
  location_id UUID REFERENCES storage_locations(id) ON DELETE SET NULL, -- Foreign key to locations
  supplier TEXT,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id TEXT -- For multi-tenancy if needed in the future
);

CREATE TABLE IF NOT EXISTS storage_locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id TEXT -- For multi-tenancy if needed in the future
);

-- Add indexes for frequently queried columns
CREATE INDEX IF NOT EXISTS idx_inventory_items_name ON inventory_items(name);
CREATE INDEX IF NOT EXISTS idx_inventory_items_category ON inventory_items(category);
CREATE INDEX IF NOT EXISTS idx_storage_locations_name ON storage_locations(name);

-- Note: For Clerk integration, user_id would typically be a string from auth().userId
-- If you were using numeric IDs from Clerk or another system, adjust the type.
-- The Zod schemas in schemas.ts should align with these table structures.
-- `location` in Item type would store location_id (UUID) from storage_locations table.

*/

console.log("Database utility initialized for PostgreSQL (NeonDB). Ensure DATABASE_URL is set.");
