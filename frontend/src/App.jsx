import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import { useAuth } from './auth/AuthContext.jsx';
import { KNOWN_TENANTS } from './tenants/tenantConfig.js';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';

// Path-based multi-tenancy: the tenant slug lives in the URL (/t/:tenant/...).
// It drives branding and routing only — the server trusts the JWT, never this.
function RequireAuth({ children }) {
  const { tenant } = useParams();
  const { isAuthenticated, tenantSlug } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to={`/t/${tenant}/login`} replace />;
  }
  // If the logged-in token belongs to a different tenant than the URL asks for,
  // send the user to the tenant their token actually authorizes.
  if (tenantSlug && tenantSlug !== tenant) {
    return <Navigate to={`/t/${tenantSlug}/dashboard`} replace />;
  }
  return children;
}

function ValidTenant({ children }) {
  const { tenant } = useParams();
  if (!KNOWN_TENANTS.includes(tenant)) {
    return <Navigate to={`/t/${KNOWN_TENANTS[0]}/login`} replace />;
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to={`/t/${KNOWN_TENANTS[0]}/login`} replace />} />
      <Route
        path="/t/:tenant/login"
        element={
          <ValidTenant>
            <LoginPage />
          </ValidTenant>
        }
      />
      <Route
        path="/t/:tenant/dashboard"
        element={
          <ValidTenant>
            <RequireAuth>
              <DashboardPage />
            </RequireAuth>
          </ValidTenant>
        }
      />
      <Route path="*" element={<Navigate to={`/t/${KNOWN_TENANTS[0]}/login`} replace />} />
    </Routes>
  );
}
