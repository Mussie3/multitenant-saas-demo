// Branding config keyed by tenant slug. The backend exposes the public
// subset (no secrets) so the login page can be themed before auth. The
// frontend keeps its own copy for instant rendering; this is the source.
export const TENANT_CONFIG = {
  'clinic-a': {
    slug: 'clinic-a',
    name: 'Clinic A — Northside Health',
    primaryColor: '#0f766e', // teal
    accentColor: '#14b8a6',
    logoText: 'NH',
  },
  'clinic-b': {
    slug: 'clinic-b',
    name: 'Clinic B — Lakeview Medical',
    primaryColor: '#6d28d9', // violet
    accentColor: '#8b5cf6',
    logoText: 'LM',
  },
};

export function getTenantBranding(slug) {
  return TENANT_CONFIG[slug] ?? null;
}
