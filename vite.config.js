import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/voice/app/' : '/',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5180, strictPort: true },
  build: {
    // personal single-user app, one bundle by design
    chunkSizeWarningLimit: 700,
  },
}));
