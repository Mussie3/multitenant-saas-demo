import { BaseRepository } from './BaseRepository.js';

export class AppointmentRepository extends BaseRepository {
  constructor(tenantId) {
    super(tenantId, 'appointments');
  }

  list() {
    return this.findAllScoped({ orderBy: 'start_time ASC' });
  }

  getById(id) {
    return this.findByIdScoped(id);
  }

  create({ patientName, clinicianName, startTime, notes }) {
    return this.insertScoped(
      ['patient_name', 'clinician_name', 'start_time', 'notes'],
      [patientName, clinicianName, startTime, notes ?? null]
    );
  }

  remove(id) {
    return this.deleteByIdScoped(id);
  }
}

// Factory: bind a repository to the tenant from the verified request context.
// Routes call this — they never `new` a repo with an arbitrary tenant id.
export function appointmentRepoFor(reqContext) {
  return new AppointmentRepository(reqContext.tenantId);
}
