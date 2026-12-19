import { AccessToken } from 'livekit-server-sdk';
import { config } from '../config/index.js';

export async function generateToken(roomId, participantName, participantId) {
  const at = new AccessToken(config.livekitApiKey, config.livekitApiSecret, {
    identity: participantId,
    name: participantName,
    ttl: '6h'
  });

  at.addGrant({
    roomJoin: true,
    room: roomId,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true
  });

  return at.toJwt();
}