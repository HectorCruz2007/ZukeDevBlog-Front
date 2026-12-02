import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// La API (ZukeDevBlog-API) corre en el puerto 8000. El proxy reenvía /api, /static y lo de la landing
// (/landing-assets, /landing-preview), así el navegador ve todo en el mismo origen (localhost:5173).
const API_TARGET = 'http://127.0.0.1:8000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': API_TARGET,
      '/static': API_TARGET,
      '/landing-assets': API_TARGET,
      '/landing-preview': API_TARGET,
    },
  },
});
