import { roomStore } from '../services/roomStore.js';
import { isLiveKitRoomNotFound, livekitRoomService } from '../services/livekitRoomService.js';
import { generateToken } from '../services/tokenService.js';
import { config } from '../config/index.js';
import { normalizeRoomId, validateRoomId } from '../utils/roomId.js';

export async function createRoom(req, res) {
  try {
    const { displayName, roomId: rawRoomId, password } = req.body;

    if (!displayName || !displayName.trim()) {
      return res.status(400).json({ error: 'Display name is required' });
    }
    if (!rawRoomId || !rawRoomId.trim()) {
      return res.status(400).json({ error: 'Room ID is required' });
    }
    if (!password || password.length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters' });
    }

    const roomId = normalizeRoomId(rawRoomId);
    const validation = validateRoomId(roomId);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const existingRoom = roomStore.find(roomId);
    let liveKitParticipantCount = 0;
    try {
      const participants = await livekitRoomService.listParticipants(roomId);
      liveKitParticipantCount = participants.length;
    } catch (err) {
      if (!isLiveKitRoomNotFound(err)) {
        throw err;
      }
    }

    if (liveKitParticipantCount > 0) {
      return res.status(409).json({ error: 'Room already exists' });
    }

    if (existingRoom) {
      if (roomStore.hasPendingParticipants(roomId)) {
        return res.status(409).json({ error: 'Room already exists' });
      }
      if (roomStore.find(roomId) === existingRoom) {
        roomStore.delete(roomId);
      } else if (roomStore.find(roomId)) {
        return res.status(409).json({ error: 'Room already exists' });
      }
    }

    const participantId = `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const token = await generateToken(roomId, displayName.trim(), participantId);

    const result = roomStore.create(roomId, password);
    if (!result.success) {
      return res.status(409).json({ error: result.error });
    }

    if (!roomStore.addParticipant(roomId, participantId, displayName.trim(), token)) {
      return res.status(403).json({ error: 'Room is full' });
    }

    return res.json({
      token,
      livekitUrl: config.livekitUrl,
      roomId,
      participantId
    });
  } catch (err) {
    console.error('Create room error:', err);
    return res.status(500).json({ error: 'Failed to create room' });
  }
}

export async function joinRoom(req, res) {
  try {
    const { displayName, roomId: rawRoomId, password } = req.body;

    if (!displayName || !displayName.trim()) {
      return res.status(400).json({ error: 'Display name is required' });
    }
    if (!rawRoomId || !rawRoomId.trim()) {
      return res.status(400).json({ error: 'Room ID is required' });
    }
    if (!password) {
      return res.status(400).json({ error: 'Password is required' });
    }

    const roomId = normalizeRoomId(rawRoomId);
    const validation = validateRoomId(roomId);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const verifyResult = roomStore.verifyPassword(roomId, password);
    if (!verifyResult.success) {
      const status = verifyResult.code === 'ROOM_NOT_FOUND' ? 404 : 401;
      return res.status(status).json({ error: verifyResult.error });
    }

    if (roomStore.isFull(roomId)) {
      return res.status(403).json({ error: 'Room is full' });
    }

    const participantId = `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const token = await generateToken(roomId, displayName.trim(), participantId);

    if (!roomStore.addParticipant(roomId, participantId, displayName.trim(), token)) {
      const roomStillExists = roomStore.find(roomId);
      return res.status(roomStillExists ? 403 : 404).json({
        error: roomStillExists ? 'Room is full' : 'Room not found'
      });
    }

    return res.json({
      token,
      livekitUrl: config.livekitUrl,
      roomId,
      participantId
    });
  } catch (err) {
    console.error('Join room error:', err);
    return res.status(500).json({ error: 'Failed to join room' });
  }
}

export function markRoomConnected(req, res) {
  const { roomId, participantId } = req.body || {};
  const authorization = req.get('authorization') || '';
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!roomId || !participantId) {
    return res.status(400).json({ error: 'Room ID and participant ID are required' });
  }
  if (!token) {
    return res.status(401).json({ error: 'Authorization token is required' });
  }
  if (!roomStore.markParticipantConnected(roomId, participantId, token)) {
    return res.status(401).json({ error: 'Invalid participant authorization' });
  }
  return res.status(204).end();
}

export function leaveRoom(req, res) {
  const { roomId, participantId } = req.body || {};
  const authorization = req.get('authorization') || '';
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!roomId || !participantId) {
    return res.status(400).json({ error: 'Room ID and participant ID are required' });
  }
  if (!token) {
    return res.status(401).json({ error: 'Authorization token is required' });
  }
  if (!roomStore.removeParticipant(roomId, participantId, token)) {
    return res.status(401).json({ error: 'Invalid participant authorization' });
  }
  return res.status(204).end();
}