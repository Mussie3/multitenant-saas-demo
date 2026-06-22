import { verifyToken } from '../auth/jwt.js';

// Extracts and verifies the JWT, then attaches the trusted tenant context to
// the request. This is the ONLY place req.context is created, so downstream
// code can rely on it being authoritative (never derived from URL or body).
export function authenticate(req, res, next) {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }

  try {
    const { userId, tenantId, tenantSlug, role } = verifyToken(token);
    req.context = Object.freeze({ userId, tenantId, tenantSlug, role });
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}
