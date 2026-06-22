// Maps a tenant branding config onto CSS custom properties so the whole UI
// re-themes per tenant without component-level color logic.
export function applyTheme(tenant) {
  if (!tenant) return;
  const root = document.documentElement;
  root.style.setProperty('--brand-primary', tenant.primaryColor);
  root.style.setProperty('--brand-accent', tenant.accentColor);
}
