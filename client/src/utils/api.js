const apiOrigin = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE = `${apiOrigin}/api/rooms`;

async function request(endpoint, options = {}) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fallbackMessage = res.status === 404
      ? 'API route not found. Check VITE_API_URL and ensure the backend is running.'
      : `Request failed with status ${res.status}`;
    throw new Error(data.error || fallbackMessage);
  }
  return data;
}

export async function createRoom({ displayName, roomId, password }) {
  return request('/create', {
    method: 'POST',
    body: JSON.stringify({ displayName, roomId, password })
  });
}

export async function joinRoom({ displayName, roomId, password }) {
  return request('/join', {
    method: 'POST',
    body: JSON.stringify({ displayName, roomId, password })
  });
}

export async function markRoomConnected({ roomId, participantId, token }) {
  return request('/connected', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ roomId, participantId })
  });
}

export async function leaveRoom({ roomId, participantId, token, keepalive = false }) {
  return request('/leave', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ roomId, participantId }),
    keepalive
  });
}