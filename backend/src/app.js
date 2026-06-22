import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { authenticate } from './middleware/authenticate.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { authRouter } from './routes/auth.routes.js';
import { appointmentRouter } from './routes/appointment.routes.js';
import { getTenantBranding } from './tenants/tenantConfig.js';

// Builds the Express app without binding a port — so tests can mount it on an
// ephemeral port and index.js can own the real listen() + lifecycle.
export function createApp() {
  const app = express();
  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json());

  app.get('/health', (_req, res) => res.json({ ok: true }));

  // Public branding so the login page can theme itself before authentication.
  app.get('/api/tenants/:slug/branding', (req, res) => {
    const branding = getTenantBranding(req.params.slug);
    if (!branding) return res.status(404).json({ error: 'Unknown tenant' });
    res.json(branding);
  });

  app.use('/api/auth', authRouter);

  // Everything below requires a valid JWT and is tenant-scoped via req.context.
  app.use('/api/appointments', authenticate, appointmentRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
