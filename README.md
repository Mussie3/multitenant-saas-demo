# Multi-Tenant SaaS Demo

A minimal but complete demonstration of **row-level tenant isolation** in a
multi-tenant SaaS application. Two clinics (`clinic-a`, `clinic-b`) share one
database and one codebase, yet neither can ever read or mutate the other's
data — even with a valid token and a hand-crafted API request.

Built as a portfolio piece. The interesting part is not the CRUD; it's *how the
isolation is enforced structurally* so that a developer cannot accidentally
leak data across tenants.

**Stack:** React + Vite · Node.js + Express · PostgreSQL (raw `pg`, no ORM).

---

## The three things this demonstrates

### 1. Tenant isolation that survives API tampering

Every appointment row carries a `tenant_id`. The tenant a request belongs to
comes **only** from the verified JWT — never from the URL, query string, or
request body. So even a logged-in user who hand-edits an API call cannot reach
another tenant:

```
# Logged in as clinic-a, try to fetch a clinic-b appointment by id:
GET /api/appointments/4   (id 4 belongs to clinic-b)
→ 403 Forbidden
```

There is no "is this row mine?" check that a developer could forget. The lookup
itself is `WHERE id = $1 AND tenant_id = $2`, so a foreign row simply isn't
found, and the handler turns "not found in your tenant" into a 403.

### 2. The repository pattern is the only path to the database

Route handlers never import the database pool and never write SQL. They receive
a repository **bound to their tenant** via a factory that reads `req.context`:

```
src/repositories/BaseRepository.js   ← injects WHERE tenant_id = $tenant into every query
src/repositories/AppointmentRepository.js
```

`BaseRepository`'s constructor throws if it isn't given a `tenantId`. Because
every query method scopes by the bound tenant, *there is no method on a
repository that can touch another tenant's rows.* Isolation is structural, not a
convention.

### 3. Config-driven per-tenant branding

Each tenant has a logo, name, and color theme in a single config object
(`tenantConfig.js`, mirrored on both ends). The frontend applies it as CSS
variables, so the entire UI re-themes per tenant with no component-level color
logic. The login page themes itself before authentication via a public
`/api/tenants/:slug/branding` endpoint.

---

## How a request flows

```
Browser  →  /t/clinic-a/dashboard            (URL slug = branding + routing only)
         →  GET /api/appointments
              Authorization: Bearer <JWT>     (JWT carries user_id, tenant_id, role)
                  │
   authenticate middleware verifies JWT ──→ req.context = { tenantId, userId, role }  (frozen)
                  │
   route handler ──→ appointmentRepoFor(req.context)   (repo bound to tenant from JWT)
                  │
   AppointmentRepository ──→ SELECT * FROM appointments WHERE tenant_id = $1
```

The URL slug and the JWT are independent. If they disagree (you paste another
tenant's URL), the frontend redirects you to the tenant your token authorizes,
and the backend ignores the slug entirely.

---

## Running it

### Option A — Docker Compose (everything)

```bash
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend:  http://localhost:4000
- The backend seeds the database on boot.

### Option B — Local (Postgres already running)

```bash
createdb saas_demo

# Backend
cd backend
npm install
DATABASE_URL="postgres://<you>@localhost:5432/saas_demo" node src/db/seed.js
DATABASE_URL="postgres://<you>@localhost:5432/saas_demo" JWT_SECRET=dev-secret npm start

# Frontend (separate terminal)
cd frontend
npm install
VITE_API_URL=http://localhost:4000 npm run dev
```

### Demo credentials

Both users share the password `password123` (seeded, plain demo passwords):

| Tenant   | URL                                   | Email                  |
|----------|---------------------------------------|------------------------|
| clinic-a | http://localhost:5173/t/clinic-a/login | admin@clinic-a.test    |
| clinic-b | http://localhost:5173/t/clinic-b/login | admin@clinic-b.test    |

Credentials are prefilled on the login page — sign in is one click.

---

## Proving isolation yourself

### In the browser console (the convincing demo)

Log in as **clinic-a**, then run this in the dev console. It uses your *real,
valid* token to request a clinic-b appointment:

```js
const { token } = JSON.parse(localStorage.getItem('saas-demo-auth'));
await fetch('http://localhost:4000/api/appointments/4', {
  headers: { Authorization: 'Bearer ' + token },
}).then(r => r.status);
// → 403
```

You hold a legitimate session and still cannot read id 4, because it belongs to
clinic-b.

### Automated smoke tests

```bash
cd backend
DATABASE_URL="postgres://<you>@localhost:5432/saas_demo" npm test
```

Covers: each tenant sees only its own rows · cross-tenant GET → 403 ·
cross-tenant DELETE → 403 with the row surviving · missing token → 401 ·
tampered token → 401.

---

## Project structure

```
backend/
  src/
    middleware/authenticate.js   JWT → req.context (the ONLY place context is set)
    repositories/                tenant-scoped DB access (the ONLY path to data)
    routes/                      thin handlers; build repos from req.context
    auth/ db/ tenants/ config/
  tests/isolation.smoke.test.js  the isolation proof
frontend/
  src/
    auth/AuthContext.jsx         token + decoded claims
    api/client.js                fetch wrapper, attaches JWT
    pages/  components/  theme/  tenants/
docker-compose.yml               postgres + backend + frontend
```

---

## Scope (deliberately minimal)

A demo, not a product. **Included:** two seeded tenants, JWT auth, tenant-scoped
repositories, appointments CRUD, config-driven branding, path-based routing,
isolation smoke tests.

**Intentionally omitted:** signup, email verification, password reset, multiple
roles, pagination/search, real-time, mobile, and tests beyond the isolation
smoke suite. Demo passwords are seeded in plaintext-to-hash and shared; the JWT
secret defaults to a dev value. None of that is production-ready by design.
