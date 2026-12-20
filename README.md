# Lite Video Call

Low-latency, mobile-compatible video calling app built with LiveKit SFU. Engineered for low-end smartphones (2–4 GB RAM, weak 4G/5G).

## Architecture

- **Backend**: Node.js + Express + `livekit-server-sdk` v2
- **Frontend**: React + Vite + `livekit-client` + `@livekit/components-react`
- **Media**: LiveKit SFU (simulcast, adaptive streaming, dynacast)
- **Chat**: LiveKit reliable data channels (zero extra backend)

## Quick Start

### Prerequisites

- Node.js 20+
- LiveKit Cloud account or self-hosted LiveKit server

### 1. Clone & Install

```bash
cd D:\Projects\lite-video-call

# Server
cd server
cp .env.example .env
# Edit .env with your LiveKit credentials
npm install

# Client (in a new terminal)
cd ../client
cp .env.example .env
npm install
```

### 2. Configure Environment

**server/.env** (required):
```env
LIVEKIT_API_KEY=your_api_key
LIVEKIT_API_SECRET=your_api_secret
LIVEKIT_URL=wss://your-project.livekit.cloud
PORT=3001
CLIENT_URL=http://localhost:5173
MAX_PARTICIPANTS=4
ROOM_TTL_MINUTES=10
```

**client/.env** (optional):
```env
VITE_API_URL=
```
Leave this blank to use Vite's `/api` proxy in local/LAN development. If the frontend and backend are deployed separately, set it to the backend origin (for example, `https://api.example.com`) and set the backend's `CLIENT_URL` to the frontend origin, then rebuild/redeploy the client.

### 3. Run Development

```bash
# Terminal 1 - Server
cd server && npm run dev

# Terminal 2 - Client
cd client && npm run dev
```

Open http://localhost:5173

#### Test on a phone over Wi-Fi

1. Connect the phone and development computer to the same Wi-Fi network.
2. Find the computer's IPv4 address with `ipconfig` on Windows.
3. Install [mkcert](https://github.com/FiloSottile/mkcert#installation) on the development computer. Stop the current Vite process, open PowerShell in `client`, and generate a certificate for the computer's IP:

   ```powershell
   mkcert -install
   mkcert -cert-file .\lan-cert.pem -key-file .\lan-key.pem 192.168.1.20 localhost 127.0.0.1
   $env:LAN_TLS_CERT = (Resolve-Path .\lan-cert.pem).Path
   $env:LAN_TLS_KEY = (Resolve-Path .\lan-key.pem).Path
   npm run dev
   ```

   Replace `192.168.1.20` with the current IPv4 address. To trust the certificate on your own Android test phone, run `mkcert -CAROOT`, transfer **only** `rootCA.pem`, and install it as a CA certificate in Android's security settings. Never transfer `rootCA-key.pem` or `lan-key.pem`.
4. Open `https://<computer-ipv4>:5173/?room=<room-id>` on the phone, allow camera/microphone permissions, and allow Node.js through Windows Firewall on private networks if the page does not load.

The Vite server enables HTTPS only when both `LAN_TLS_CERT` and `LAN_TLS_KEY` are set; otherwise it serves HTTP for desktop development. The `/api` proxy still forwards to the local backend. Plain HTTP over a LAN can load the app but cannot provide camera/microphone access. Use the actual room ID in the invite URL (for example, `?room=123`), or use **Copy link** in the call.

### 4. Production Build

```bash
cd client && npm run build
# Serve dist/ with any static host (nginx, Vercel, Netlify, etc.)
```

## Features

| Feature | Implementation |
|---------|---------------|
| Custom Room ID + Password | `POST /api/rooms/create`, `POST /api/rooms/join` |
| bcrypt password hashing | Server-side only, never exposed to client |
| In-call chat | LiveKit data channels (topic: `chat`) |
| Quality modes | Auto (480p), Lite (360p), Audio Only |
| Simulcast + Dynacast | Enabled by default |
| Mobile optimizations | 100dvh, safe-area insets, 44px touch targets |
| Participant cap | Default 4 (configurable via `MAX_PARTICIPANTS`) |
| Auto-cleanup | Empty rooms deleted after 10 min |

## API Endpoints

### Create Room
```
POST /api/rooms/create
Content-Type: application/json

{
  "displayName": "Alice",
  "roomId": "my-call-room",
  "password": "secret123"
}
```
Response: `{ token, livekitUrl, roomId, participantId }`

### Join Room
```
POST /api/rooms/join
Content-Type: application/json

{
  "displayName": "Bob",
  "roomId": "my-call-room",
  "password": "secret123"
}
```
Errors: `404 Room not found`, `401 Incorrect password`, `403 Room is full`

## Invite Links

Share `https://your-domain.com/?room=my-call-room` — the Join tab auto-fills the Room ID.

## Project Structure

```
lite-video-call/
├── server/
│   ├── src/
│   │   ├── config/index.js          # Env validation
│   │   ├── routes/rooms.js          # API routes
│   │   ├── controllers/roomController.js
│   │   ├── services/
│   │   │   ├── livekitRoomService.js # LiveKit room administration
│   │   │   ├── roomStore.js         # In-memory room store (swap to Redis)
│   │   │   └── tokenService.js      # LiveKit JWT generation (v2 syntax)
│   │   ├── utils/roomId.js          # Normalization & validation
│   │   └── index.js                 # App bootstrap
│   ├── package.json
│   └── .env.example
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── LandingForm.jsx      # Create/Join tabs
│   │   │   ├── VideoGrid.jsx        # Participant video tiles
│   │   │   ├── ControlBar.jsx       # Cam/Mic/Quality/Leave
│   │   │   ├── ChatPanel.jsx        # In-call chat panel
│   │   │   └── StatusBadge.jsx      # Connection status
│   │   ├── hooks/
│   │   │   ├── useCallRoom.js       # Room connection + quality
│   │   │   └── useChatChannel.js    # Data-channel chat
│   │   ├── services/api.js          # API client
│   │   ├── utils/
│   │   │   ├── api.js               # Fetch wrappers
│   │   │   └── invite.js            # URL helpers
│   │   ├── App.jsx                  # Main app + call screen
│   │   ├── main.jsx                 # Entry point
│   │   └── styles.css               # Design system
│   ├── package.json
│   ├── vite.config.js
│   └── .env.example
├── .gitignore
└── README.md
```

## Low-End Device Optimizations

- Outgoing video capped at 480p/24fps (~800 kbps) by default
- Lite mode: 360p/24fps (~500 kbps)
- Audio Only mode: disables camera entirely
- Opus audio with echo cancellation, noise suppression, auto-gain
- Simulcast layers: 180p / 360p / 480p
- `adaptiveStream: true` + `dynacast: true` on Room
- No backdrop-blur, gradients, or heavy animations
- Clean disconnect on tab close / page hide

## License

MIT