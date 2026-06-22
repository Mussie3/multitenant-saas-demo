import { useState } from 'react';

const empty = { patientName: '', clinicianName: '', startTime: '', notes: '' };

export default function AppointmentForm({ onCreate, creating }) {
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!form.patientName || !form.clinicianName || !form.startTime) {
      setError('Patient, clinician and start time are required.');
      return;
    }
    try {
      // datetime-local has no timezone; convert to ISO for the API.
      await onCreate({ ...form, startTime: new Date(form.startTime).toISOString() });
      setForm(empty);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <div className="form-grid">
        <div className="field">
          <label>Patient name</label>
          <input value={form.patientName} onChange={set('patientName')} placeholder="Jane Doe" />
        </div>
        <div className="field">
          <label>Clinician</label>
          <input value={form.clinicianName} onChange={set('clinicianName')} placeholder="Dr. Smith" />
        </div>
        <div className="field">
          <label>Start time</label>
          <input type="datetime-local" value={form.startTime} onChange={set('startTime')} />
        </div>
        <div className="field">
          <label>Notes (optional)</label>
          <input value={form.notes} onChange={set('notes')} placeholder="Follow-up" />
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      <button type="submit" disabled={creating}>
        {creating ? 'Adding…' : 'Add appointment'}
      </button>
    </form>
  );
}
