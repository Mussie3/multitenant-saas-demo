-- Multi-tenant schema. Every tenant-owned row carries tenant_id, and the
-- repository layer guarantees every query filters on it.

DROP TABLE IF EXISTS appointments;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS tenants;

CREATE TABLE tenants (
  id          SERIAL PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,          -- e.g. 'clinic-a' (used in URLs + branding)
  name        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id             SERIAL PRIMARY KEY,
  tenant_id      INTEGER NOT NULL REFERENCES tenants(id),
  email          TEXT NOT NULL,
  password_hash  TEXT NOT NULL,
  role           TEXT NOT NULL DEFAULT 'user',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- email is unique per tenant, not globally: clinic-a and clinic-b may both
  -- have an 'admin@...' without collision.
  UNIQUE (tenant_id, email)
);

CREATE TABLE appointments (
  id              SERIAL PRIMARY KEY,
  tenant_id       INTEGER NOT NULL REFERENCES tenants(id),
  patient_name    TEXT NOT NULL,
  clinician_name  TEXT NOT NULL,
  start_time      TIMESTAMPTZ NOT NULL,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Composite index leads with tenant_id: every read is tenant-scoped, so the
-- planner can use this for both list and by-id lookups.
CREATE INDEX idx_appointments_tenant ON appointments (tenant_id, start_time);
