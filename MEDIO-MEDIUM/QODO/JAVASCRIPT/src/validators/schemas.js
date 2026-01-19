export function validatePagination(query) {
  const page = Math.max(1, parseInt(query.page || '1', 10));
  const size = Math.min(100, Math.max(1, parseInt(query.size || '10', 10)));
  return { page, size };
}

export function validateRoomPayload(body) {
  const { name, capacity, resources } = body || {};
  if (!name || typeof name !== 'string') throw Object.assign(new Error('Nombre requerido'), { status: 400 });
  const cap = Number(capacity);
  if (!Number.isFinite(cap) || cap < 1) throw Object.assign(new Error('Capacidad inválida'), { status: 400 });
  let res = resources || [];
  if (!Array.isArray(res)) throw Object.assign(new Error('Resources debe ser arreglo de strings'), { status: 400 });
  res = res.map(String).map(s => s.trim()).filter(Boolean);
  return { name: name.trim(), capacity: cap, resources: res };
}

export function validateReservationPayload(body) {
  const { roomId, start, end } = body || {};
  const rid = Number(roomId);
  if (!Number.isInteger(rid)) throw Object.assign(new Error('roomId inválido'), { status: 400 });
  if (!start || !end) throw Object.assign(new Error('start y end requeridos (ISO-8601 UTC)'), { status: 400 });
  return { roomId: rid, start, end };
}
