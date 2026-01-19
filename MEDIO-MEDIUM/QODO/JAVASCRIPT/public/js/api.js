const api = {
  async request(path, options = {}) {
    const res = await fetch(path, { credentials: 'include', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, ...options });
    const ct = res.headers.get('content-type') || '';
    const data = ct.includes('application/json') ? await res.json() : await res.text();
    if (!res.ok) throw Object.assign(new Error(data.error || res.statusText), { status: res.status });
    return data;
  },
  me() { return this.request('/auth/me'); },
  register(p) { return this.request('/auth/register', { method: 'POST', body: JSON.stringify(p) }); },
  login(p) { return this.request('/auth/login', { method: 'POST', body: JSON.stringify(p) }); },
  logout() { return this.request('/auth/logout', { method: 'POST' }); },
  listRooms(params = {}) {
    const q = new URLSearchParams(params).toString();
    return this.request('/rooms' + (q ? '?' + q : ''));
  },
  getRoom(id) { return this.request('/rooms/' + id); },
  roomAvailability(id, date) { return this.request(`/rooms/${id}/availability?date=${date}`); },
  createRoom(p) { return this.request('/rooms', { method: 'POST', body: JSON.stringify(p) }); },
  updateRoom(id, p) { return this.request('/rooms/' + id, { method: 'PATCH', body: JSON.stringify(p) }); },
  deleteRoom(id) { return this.request('/rooms/' + id, { method: 'DELETE' }); },
  createReservation(p) { return this.request('/reservations', { method: 'POST', body: JSON.stringify(p) }); },
  listReservations(params = {}) {
    const q = new URLSearchParams(params).toString();
    return this.request('/reservations' + (q ? '?' + q : ''));
  },
  myReservations(params = {}) {
    const q = new URLSearchParams(params).toString();
    return this.request('/my/reservations' + (q ? '?' + q : ''));
  },
  cancelReservation(id) { return this.request(`/reservations/${id}/cancel`, { method: 'PATCH' }); }
};

window.api = api;
