import 'dotenv/config';

const required = [
  'LIVEKIT_API_KEY',
  'LIVEKIT_API_SECRET',
  'LIVEKIT_URL',
  'PORT'
];

function validateEnv() {
  const missing = required.filter(key => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
  return {
    livekitApiKey: process.env.LIVEKIT_API_KEY,
    livekitApiSecret: process.env.LIVEKIT_API_SECRET,
    livekitUrl: process.env.LIVEKIT_URL,
    port: parseInt(process.env.PORT, 10) || 3001,
    maxParticipants: parseInt(process.env.MAX_PARTICIPANTS, 10) || 4,
    roomTtlMinutes: parseInt(process.env.ROOM_TTL_MINUTES, 10) || 10,
    clientUrl: process.env.CLIENT_URL || 'http://localhost:5173'
  };
}

export const config = validateEnv();