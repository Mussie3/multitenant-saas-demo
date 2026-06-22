import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

// The token is the single source of truth for tenant_id. The URL path
// (/t/clinic-a/...) is cosmetic; the server only ever trusts these claims.
export function signToken({ userId, tenantId, tenantSlug, role }) {
  return jwt.sign(
    { sub: userId, tenant_id: tenantId, tenant_slug: tenantSlug, role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export function verifyToken(token) {
  const payload = jwt.verify(token, env.jwtSecret);
  return {
    userId: payload.sub,
    tenantId: payload.tenant_id,
    tenantSlug: payload.tenant_slug,
    role: payload.role,
  };
}
