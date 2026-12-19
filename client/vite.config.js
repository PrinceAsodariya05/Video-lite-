import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const tlsKeyPath = process.env.LAN_TLS_KEY;
const tlsCertPath = process.env.LAN_TLS_CERT;

if (Boolean(tlsKeyPath) !== Boolean(tlsCertPath)) {
  throw new Error('Set both LAN_TLS_KEY and LAN_TLS_CERT to enable HTTPS.');
}

const https = tlsKeyPath
  ? {
      key: readFileSync(tlsKeyPath),
      cert: readFileSync(tlsCertPath)
    }
  : undefined;

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    https,
    proxy: {
      '/api': 'http://localhost:3001'
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  }
});