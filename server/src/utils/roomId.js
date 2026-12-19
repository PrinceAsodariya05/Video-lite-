const ROOM_ID_REGEX = /^[a-z0-9-]{3,24}$/;

export function normalizeRoomId(raw) {
  if (!raw || typeof raw !== 'string') {
    return '';
  }
  return raw.trim().toLowerCase().replace(/\s+/g, '-');
}

export function validateRoomId(roomId) {
  if (!roomId) {
    return { valid: false, error: 'Room ID is required' };
  }
  if (!ROOM_ID_REGEX.test(roomId)) {
    return {
      valid: false,
      error: 'Room ID must be 3-24 characters, lowercase letters, numbers, and hyphens only'
    };
  }
  return { valid: true };
}