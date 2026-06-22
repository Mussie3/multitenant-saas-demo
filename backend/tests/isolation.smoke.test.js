import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { closePool } from '../src/db/pool.js';

// Smoke test for the core promise of this demo: a tenant can never read or
// mutate another tenant's data, even with a valid token and a guessed id.
//
// Requires a seeded database. Run:
//   DATABASE_URL=... node src/db/seed.js
//   DATABASE_URL=... node --test tests/

let baseUrl;
let server;

async function login(tenantSlug, email) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tenantSlug, email, password: 'password123' }),
  });
  assert.equal(res.status, 200, `login for ${tenantSlug} should succeed`);
  return (await res.json()).token;
}

const authed = (token) => ({ Authorization: `Bearer ${token}` });

before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://localhost:${server.address().port}`;
      resolve();
    });
  });
});

after(async () => {
  server.close();
  await closePool();
});

test('each tenant sees only its own appointments', async () => {
  const tokenA = await login('clinic-a', 'admin@clinic-a.test');
  const tokenB = await login('clinic-b', 'admin@clinic-b.test');

  const listA = await (await fetch(`${baseUrl}/api/appointments`, { headers: authed(tokenA) })).json();
  const listB = await (await fetch(`${baseUrl}/api/appointments`, { headers: authed(tokenB) })).json();

  const idsA = new Set(listA.map((a) => a.id));
  const idsB = new Set(listB.map((a) => a.id));
  const overlap = [...idsA].filter((id) => idsB.has(id));
  assert.equal(overlap.length, 0, 'tenant appointment id sets must not overlap');
});

test('cross-tenant GET by id returns 403, not the other tenant\'s row', async () => {
  const tokenA = await login('clinic-a', 'admin@clinic-a.test');
  const tokenB = await login('clinic-b', 'admin@clinic-b.test');

  // Grab a real id owned by clinic-b.
  const listB = await (await fetch(`${baseUrl}/api/appointments`, { headers: authed(tokenB) })).json();
  const victimId = listB[0].id;

  const res = await fetch(`${baseUrl}/api/appointments/${victimId}`, { headers: authed(tokenA) });
  assert.equal(res.status, 403, 'clinic-a must be forbidden from reading clinic-b row');
});

test('cross-tenant DELETE returns 403 and leaves the row intact', async () => {
  const tokenA = await login('clinic-a', 'admin@clinic-a.test');
  const tokenB = await login('clinic-b', 'admin@clinic-b.test');

  const listB = await (await fetch(`${baseUrl}/api/appointments`, { headers: authed(tokenB) })).json();
  const victimId = listB[0].id;

  const del = await fetch(`${baseUrl}/api/appointments/${victimId}`, {
    method: 'DELETE',
    headers: authed(tokenA),
  });
  assert.equal(del.status, 403, 'cross-tenant delete must be forbidden');

  const stillThere = await fetch(`${baseUrl}/api/appointments/${victimId}`, { headers: authed(tokenB) });
  assert.equal(stillThere.status, 200, 'clinic-b row must survive the attempted delete');
});

test('no token is rejected with 401', async () => {
  const res = await fetch(`${baseUrl}/api/appointments`);
  assert.equal(res.status, 401);
});

test('tampered token is rejected with 401', async () => {
  const res = await fetch(`${baseUrl}/api/appointments`, {
    headers: authed('not.a.real.jwt'),
  });
  assert.equal(res.status, 401);
});
