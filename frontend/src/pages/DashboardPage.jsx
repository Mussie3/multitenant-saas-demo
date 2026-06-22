import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { api } from '../api/client.js';
import { applyTheme } from '../theme/applyTheme.js';
import BrandHeader from '../components/BrandHeader.jsx';
import AppointmentList from '../components/AppointmentList.jsx';
import AppointmentForm from '../components/AppointmentForm.jsx';

export default function DashboardPage() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const token = session?.token;
  const tenant = session?.tenant;

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    applyTheme(tenant);
  }, [tenant]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setAppointments(await api.listAppointments(token));
    } catch (err) {
      setError(err.message);
      if (err.status === 401) handleLogout();
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  function handleLogout() {
    const slug = session?.tenant?.slug;
    logout();
    navigate(`/t/${slug ?? ''}/login`, { replace: true });
  }

  async function handleCreate(form) {
    setCreating(true);
    try {
      const created = await api.createAppointment(token, form);
      setAppointments((list) =>
        [...list, created].sort((a, b) => new Date(a.start_time) - new Date(b.start_time))
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id) {
    setDeletingId(id);
    try {
      await api.deleteAppointment(token, id);
      setAppointments((list) => list.filter((a) => a.id !== id));
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div>
      <div className="topbar">
        <BrandHeader tenant={tenant} />
        <div className="spacer" />
        <span className="who">{session?.user?.email}</span>
        <button className="secondary" onClick={handleLogout}>
          Sign out
        </button>
      </div>

      <div className="container">
        <div className="section-title">Appointments</div>
        {loading ? (
          <div className="empty">Loading…</div>
        ) : error ? (
          <p className="error">{error}</p>
        ) : (
          <AppointmentList
            appointments={appointments}
            onDelete={handleDelete}
            deletingId={deletingId}
          />
        )}

        <div className="section-title">New appointment</div>
        <AppointmentForm onCreate={handleCreate} creating={creating} />
      </div>
    </div>
  );
}
