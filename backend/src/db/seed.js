import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import bcrypt from 'bcryptjs';
import { pool, closePool } from './pool.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Plain-text demo passwords (printed below so the demo is reproducible).
// Real systems would never seed shared/known passwords.
const DEMO_PASSWORD = 'password123';

async function run() {
  const schema = readFileSync(join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schema);
  console.log('✓ schema applied');

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const { rows: tenants } = await pool.query(
    `INSERT INTO tenants (slug, name) VALUES
       ('clinic-a', 'Clinic A — Northside Health'),
       ('clinic-b', 'Clinic B — Lakeview Medical')
     RETURNING id, slug`
  );
  const bySlug = Object.fromEntries(tenants.map((t) => [t.slug, t.id]));
  console.log('✓ tenants seeded:', bySlug);

  await pool.query(
    `INSERT INTO users (tenant_id, email, password_hash, role) VALUES
       ($1, 'admin@clinic-a.test', $3, 'user'),
       ($2, 'admin@clinic-b.test', $3, 'user')`,
    [bySlug['clinic-a'], bySlug['clinic-b'], passwordHash]
  );
  console.log('✓ users seeded');

  await pool.query(
    `INSERT INTO appointments (tenant_id, patient_name, clinician_name, start_time, notes) VALUES
       ($1, 'Alice Brenner',  'Dr. Okafor',   now() + interval '1 day',  'Follow-up: blood pressure'),
       ($1, 'Bilal Yusuf',    'Dr. Okafor',   now() + interval '2 day',  'Annual physical'),
       ($1, 'Carmen Diaz',    'Dr. Lindqvist', now() + interval '3 day', 'Lab results review'),
       ($2, 'David Nkemelu',  'Dr. Schmidt',  now() + interval '1 day',  'Knee consultation'),
       ($2, 'Eun-ji Park',    'Dr. Schmidt',  now() + interval '2 day',  'Post-op check'),
       ($2, 'Farah Haddad',   'Dr. Moreau',   now() + interval '4 day',  'New patient intake')`,
    [bySlug['clinic-a'], bySlug['clinic-b']]
  );
  console.log('✓ appointments seeded');

  console.log('\nDemo login credentials (all share password "%s"):', DEMO_PASSWORD);
  console.log('  clinic-a → admin@clinic-a.test');
  console.log('  clinic-b → admin@clinic-b.test');
}

run()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(closePool);
