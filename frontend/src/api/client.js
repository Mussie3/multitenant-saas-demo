const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';

// Thin fetch wrapper. Attaches the JWT and normalizes errors. The token is
// the only thing that conveys tenant identity to the server.
async function request(path, { token, method = 'GET', body } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  login: (tenantSlug, email, password) =>
    request('/api/auth/login', { method: 'POST', body: { tenantSlug, email, password } }),

  listAppointments: (token) => request('/api/appointments', { token }),

  getAppointment: (token, id) => request(`/api/appointments/${id}`, { token }),

  createAppointment: (token, appointment) =>
    request('/api/appointments', { token, method: 'POST', body: appointment }),

  deleteAppointment: (token, id) =>
    request(`/api/appointments/${id}`, { token, method: 'DELETE' }),
};
