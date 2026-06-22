import { Router } from 'express';
import { pool } from '../db/pool.js';
import { verifyPassword } from '../auth/password.js';
import { signToken } from '../auth/jwt.js';
import { getTenantBranding } from '../tenants/tenantConfig.js';

export const authRouter = Router();

// Login is the one lookup that runs BEFORE a tenant context exists — identity
// has to be established first. It is still scoped by the tenant slug the user
// is logging into, so credentials are matched within a single tenant.
authRouter.post('/login', async (req, res) => {
  const { tenantSlug, email, password } = req.body ?? {};
  if (!tenantSlug || !email || !password) {
    return res.status(400).json({ error: 'tenantSlug, email and password are required' });
  }

  const { rows } = await pool.query(
    `SELECT u.id, u.email, u.password_hash, u.role, u.tenant_id, t.slug AS tenant_slug
       FROM users u
       JOIN tenants t ON t.id = u.tenant_id
      WHERE t.slug = $1 AND u.email = $2`,
    [tenantSlug, email]
  );
  const user = rows[0];

  // Same response whether the tenant/email is unknown or the password is wrong.
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = signToken({
    userId: user.id,
    tenantId: user.tenant_id,
    tenantSlug: user.tenant_slug,
    role: user.role,
  });

  res.json({
    token,
    user: { id: user.id, email: user.email, role: user.role },
    tenant: getTenantBranding(user.tenant_slug),
  });
});
