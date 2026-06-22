import { Router } from 'express';
import { appointmentRepoFor } from '../repositories/AppointmentRepository.js';
import { HttpError } from '../middleware/errorHandler.js';

export const appointmentRouter = Router();

// Wrap async handlers so thrown errors reach the central error handler.
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// All handlers below build their repository from req.context only — the
// tenant_id can never come from the URL, query string or body.

appointmentRouter.get(
  '/',
  h(async (req, res) => {
    const repo = appointmentRepoFor(req.context);
    res.json(await repo.list());
  })
);

appointmentRouter.get(
  '/:id',
  h(async (req, res) => {
    const repo = appointmentRepoFor(req.context);
    const appointment = await repo.getById(Number(req.params.id));
    // Not found within THIS tenant. Whether the id belongs to another tenant
    // or doesn't exist at all, the caller learns nothing — we return 403.
    if (!appointment) {
      throw new HttpError(403, 'Forbidden: appointment not found in your tenant');
    }
    res.json(appointment);
  })
);

appointmentRouter.post(
  '/',
  h(async (req, res) => {
    const { patientName, clinicianName, startTime, notes } = req.body ?? {};
    if (!patientName || !clinicianName || !startTime) {
      throw new HttpError(400, 'patientName, clinicianName and startTime are required');
    }
    const repo = appointmentRepoFor(req.context);
    const created = await repo.create({ patientName, clinicianName, startTime, notes });
    res.status(201).json(created);
  })
);

appointmentRouter.delete(
  '/:id',
  h(async (req, res) => {
    const repo = appointmentRepoFor(req.context);
    const deleted = await repo.remove(Number(req.params.id));
    if (!deleted) {
      throw new HttpError(403, 'Forbidden: appointment not found in your tenant');
    }
    res.status(204).end();
  })
);
