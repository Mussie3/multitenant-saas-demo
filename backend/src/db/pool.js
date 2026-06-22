import pg from 'pg';
import { env } from '../config/env.js';

// Single shared connection pool for the whole process.
// Repositories receive a tenant-scoped wrapper around this — they never
// import the pool directly, so there is no un-scoped path to the database.
export const pool = new pg.Pool({
  connectionString: env.databaseUrl,
  // Managed providers terminate SSL with certs node-pg won't chain-verify by
  // default; rejectUnauthorized:false is the standard setting for them.
  ssl: env.databaseSsl ? { rejectUnauthorized: false } : false,
});

export async function closePool() {
  await pool.end();
}
