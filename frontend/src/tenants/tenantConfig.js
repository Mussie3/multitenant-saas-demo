// Frontend copy of tenant branding, keyed by slug. Mirrors the backend's
// tenants/tenantConfig.js (the source of truth). Kept here so the login page
// can theme instantly without a round-trip; the backend's /branding endpoint
// is the authoritative version used after a tenant is resolved.
export const TENANT_CONFIG = {
  'clinic-a': {
    slug: 'clinic-a',
    name: 'Clinic A — Northside Health',
    primaryColor: '#0f766e',
    accentColor: '#14b8a6',
    logoText: 'NH',
  },
  'clinic-b': {
    slug: 'clinic-b',
    name: 'Clinic B — Lakeview Medical',
    primaryColor: '#6d28d9',
    accentColor: '#8b5cf6',
    logoText: 'LM',
  },
};

export const KNOWN_TENANTS = Object.keys(TENANT_CONFIG);

export function getTenant(slug) {
  return TENANT_CONFIG[slug] ?? null;
}
