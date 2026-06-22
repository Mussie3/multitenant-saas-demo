import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { getTenant, KNOWN_TENANTS } from '../tenants/tenantConfig.js';
import { applyTheme } from '../theme/applyTheme.js';
import BrandHeader from '../components/BrandHeader.jsx';

export default function LoginPage() {
  const { tenant: slug } = useParams();
  const navigate = useNavigate();
  const { login, isAuthenticated, tenantSlug } = useAuth();
  const tenant = getTenant(slug);

  // Prefill demo credentials so the page is one click to a working session.
  const [email, setEmail] = useState(`admin@${slug}.test`);
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Theme the login page from the tenant in the URL, before any auth.
  useEffect(() => {
    applyTheme(tenant);
    setEmail(`admin@${slug}.test`);
  }, [slug, tenant]);

  // Already logged in? Go straight to the dashboard of the token's tenant.
  useEffect(() => {
    if (isAuthenticated && tenantSlug) {
      navigate(`/t/${tenantSlug}/dashboard`, { replace: true });
    }
  }, [isAuthenticated, tenantSlug, navigate]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { tenant: branding } = await login(slug, email, password);
      navigate(`/t/${branding?.slug ?? slug}/dashboard`, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <BrandHeader tenant={tenant} />
        <h1>Sign in</h1>
        <p className="sub">Tenant: {slug}</p>

        <form onSubmit={submit}>
          <div className="field">
            <label>Email</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
          </div>
          <div className="field">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          {error && <p className="error">{error}</p>}
          <button type="submit" disabled={busy} style={{ width: '100%', marginTop: 8 }}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="hint">
          Demo: credentials are prefilled. Switch tenant to see the branding and
          data change.
        </div>
        <div className="tenant-switch">
          {KNOWN_TENANTS.map((t) => (
            <Link key={t} to={`/t/${t}/login`} className={t === slug ? 'active' : ''}>
              {t}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
