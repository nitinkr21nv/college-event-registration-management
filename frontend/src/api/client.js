const API_BASE = '/api';

class ApiClient {
  getToken() {
    return localStorage.getItem('campuspulse_token');
  }

  setToken(token) {
    if (token) localStorage.setItem('campuspulse_token', token);
    else localStorage.removeItem('campuspulse_token');
  }

  async request(endpoint, options = {}) {
    const token = this.getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };

    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    let data = {};
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      const text = await res.text();
      data = { message: text };
    }

    if (!res.ok) {
      const err = new Error(data.message || `Request failed (${res.status})`);
      err.status = res.status;
      err.details = data.details;
      throw err;
    }

    return data;
  }

  // Auth
  register(payload) {
    return this.request('/auth/register', { method: 'POST', body: JSON.stringify(payload) });
  }
  login(payload) {
    return this.request('/auth/login', { method: 'POST', body: JSON.stringify(payload) });
  }
  getMe() {
    return this.request('/auth/me');
  }
  updateProfile(payload) {
    return this.request('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) });
  }
  changePassword(payload) {
    return this.request('/auth/password', { method: 'PUT', body: JSON.stringify(payload) });
  }

  // Events
  getEvents(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const query = qs.toString();
    return this.request(`/events${query ? `?${query}` : ''}`);
  }
  getEventById(id) {
    return this.request(`/events/${id}`);
  }
  createEvent(payload) {
    return this.request('/events', { method: 'POST', body: JSON.stringify(payload) });
  }
  updateEvent(id, payload) {
    return this.request(`/events/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
  }
  cancelEvent(id) {
    return this.request(`/events/${id}/cancel`, { method: 'PATCH' });
  }
  deleteEvent(id, hard = false) {
    return this.request(`/events/${id}${hard ? '?hard=true' : ''}`, { method: 'DELETE' });
  }

  // Registrations
  registerForEvent(eventId, notes = '') {
    return this.request(`/events/${eventId}/register`, {
      method: 'POST',
      body: JSON.stringify({ notes }),
    });
  }
  getMyRegistrations(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const query = qs.toString();
    return this.request(`/registrations/my${query ? `?${query}` : ''}`);
  }
  cancelRegistration(regId) {
    return this.request(`/registrations/${regId}`, { method: 'DELETE' });
  }
  submitFeedback(regId, payload) {
    return this.request(`/registrations/${regId}/feedback`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Organizer
  getOrganizerDashboard(scope) {
    return this.request(`/organizer/dashboard${scope ? `?scope=${scope}` : ''}`);
  }
  getEventRegistrations(eventId, params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const query = qs.toString();
    return this.request(`/events/${eventId}/registrations${query ? `?${query}` : ''}`);
  }
  updateAttendance(eventId, regId, status) {
    return this.request(`/events/${eventId}/registrations/${regId}/attendance`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  // Admin
  getAdminAnalytics() {
    return this.request('/admin/analytics');
  }
  getAdminUsers(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.request(`/admin/users${qs ? `?${qs}` : ''}`);
  }
  updateUserRole(userId, role) {
    return this.request(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  }

  // Notifications
  getNotifications() {
    return this.request('/notifications');
  }
  markNotificationRead(id) {
    return this.request(`/notifications/${id}/read`, { method: 'PATCH' });
  }
  markAllNotificationsRead() {
    return this.request('/notifications/read-all', { method: 'PATCH' });
  }
}

export const api = new ApiClient();
