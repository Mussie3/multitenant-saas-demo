function formatWhen(iso) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AppointmentList({ appointments, onDelete, deletingId }) {
  if (appointments.length === 0) {
    return <div className="empty">No appointments yet. Create one below.</div>;
  }
  return (
    <div>
      {appointments.map((a) => (
        <div className="appt" key={a.id}>
          <div className="meta">
            <div className="name">{a.patient_name}</div>
            <div className="detail">
              with {a.clinician_name}
              {a.notes ? ` · ${a.notes}` : ''}
            </div>
          </div>
          <div className="when">{formatWhen(a.start_time)}</div>
          <button
            className="danger"
            onClick={() => onDelete(a.id)}
            disabled={deletingId === a.id}
          >
            {deletingId === a.id ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      ))}
    </div>
  );
}
