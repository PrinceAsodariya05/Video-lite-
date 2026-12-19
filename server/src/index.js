import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import roomsRouter from './routes/rooms.js';

const app = express();

app.use(cors({
  origin: config.clientUrl,
  credentials: true
}));
app.use(express.json());

app.get('/health', (_, res) => res.json({ status: 'ok' }));
app.use('/api/rooms', roomsRouter);

app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(config.port, () => {
  console.log(`Server running on port ${config.port}`);
  console.log(`LiveKit URL: ${config.livekitUrl}`);
});