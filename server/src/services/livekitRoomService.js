import { RoomServiceClient, TwirpError } from 'livekit-server-sdk';
import { config } from '../config/index.js';

const livekitHttpUrl = config.livekitUrl
  .replace(/^wss:/i, 'https:')
  .replace(/^ws:/i, 'http:');

export const livekitRoomService = new RoomServiceClient(
  livekitHttpUrl,
  config.livekitApiKey,
  config.livekitApiSecret
);

export function isLiveKitRoomNotFound(error) {
  return error instanceof TwirpError
    && error.status === 404
    && error.code === 'not_found';
}
