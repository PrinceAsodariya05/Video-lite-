import bcrypt from 'bcryptjs';
import { createHash, timingSafeEqual } from 'node:crypto';
import { config } from '../config/index.js';

const rooms = new Map();
const cleanupIntervals = new Map();
const pendingParticipantTtlMs = 30_000;

function hashToken(token) {
  return createHash('sha256').update(token).digest();
}

function scheduleCleanup(roomId) {
  if (cleanupIntervals.has(roomId)) {
    clearTimeout(cleanupIntervals.get(roomId));
  }
  const timeout = setTimeout(() => {
    const room = rooms.get(roomId);
    if (room && room.participants.size === 0) {
      rooms.delete(roomId);
      cleanupIntervals.delete(roomId);
    }
  }, config.roomTtlMinutes * 60 * 1000);
  cleanupIntervals.set(roomId, timeout);
}

export const roomStore = {
  create(roomId, password) {
    const normalized = roomId.trim().toLowerCase().replace(/\s+/g, '-');
    if (rooms.has(normalized)) {
      return { success: false, error: 'Room already exists', code: 'ROOM_EXISTS' };
    }
    const passwordHash = bcrypt.hashSync(password, 10);
    const room = {
      roomId: normalized,
      passwordHash,
      createdAt: Date.now(),
      participants: new Map()
    };
    rooms.set(normalized, room);
    scheduleCleanup(normalized);
    return { success: true, room };
  },

  find(roomId) {
    const normalized = roomId.trim().toLowerCase().replace(/\s+/g, '-');
    return rooms.get(normalized) || null;
  },

  verifyPassword(roomId, password) {
    const room = this.find(roomId);
    if (!room) {
      return { success: false, error: 'Room not found', code: 'ROOM_NOT_FOUND' };
    }
    const valid = bcrypt.compareSync(password, room.passwordHash);
    if (!valid) {
      return { success: false, error: 'Incorrect password', code: 'INVALID_PASSWORD' };
    }
    return { success: true, room };
  },

  addParticipant(roomId, participantId, participantName, token) {
    const room = this.find(roomId);
    if (!room || room.participants.size >= config.maxParticipants) return false;
    room.participants.set(participantId, {
      name: participantName,
      joinedAt: Date.now(),
      connected: false,
      tokenHash: hashToken(token)
    });
    if (cleanupIntervals.has(roomId)) {
      clearTimeout(cleanupIntervals.get(roomId));
      cleanupIntervals.delete(roomId);
    }
    return true;
  },

  hasPendingParticipants(roomId) {
    const room = this.find(roomId);
    if (!room) return false;
    const now = Date.now();
    return Array.from(room.participants.values()).some(
      participant => !participant.connected && now - participant.joinedAt < pendingParticipantTtlMs
    );
  },

  markParticipantConnected(roomId, participantId, token) {
    const room = this.find(roomId);
    const participant = room?.participants.get(participantId);
    if (!participant) return false;

    const tokenHash = hashToken(token);
    if (!timingSafeEqual(participant.tokenHash, tokenHash)) return false;
    participant.connected = true;
    return true;
  },

  removeParticipant(roomId, participantId, token) {
    const room = this.find(roomId);
    if (!room) return true;
    const participant = room.participants.get(participantId);
    if (!participant) return true;

    const tokenHash = hashToken(token);
    if (!timingSafeEqual(participant.tokenHash, tokenHash)) return false;

    room.participants.delete(participantId);
    if (room.participants.size === 0) {
      this.delete(roomId);
    }
    return true;
  },

  getParticipantCount(roomId) {
    const room = this.find(roomId);
    return room ? room.participants.size : 0;
  },

  isFull(roomId) {
    const room = this.find(roomId);
    if (!room) return true;
    return room.participants.size >= config.maxParticipants;
  },

  delete(roomId) {
    const normalized = roomId.trim().toLowerCase().replace(/\s+/g, '-');
    if (cleanupIntervals.has(normalized)) {
      clearTimeout(cleanupIntervals.get(normalized));
      cleanupIntervals.delete(normalized);
    }
    return rooms.delete(normalized);
  }
};