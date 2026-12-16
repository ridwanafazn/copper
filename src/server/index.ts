import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { createServer as buatVite } from 'vite';
import { LOKASI_DB, bukaDb } from '../core/db.ts';
import { buatApp } from './app.ts';

// Satu proses, satu port: /api dijawab Express, sisanya (halaman React) dijawab Vite.
const app = buatApp(bukaDb(LOKASI_DB));
const server = createServer(app);
const vite = await buatVite({
  // Konfigurasi ditulis di sini: vite.config.ts membuat file sementara yang memicu node --watch terus-menerus.
  configFile: false,
  root: fileURLToPath(new URL('../web', import.meta.url)),
  plugins: [react(), tailwindcss()],
  server: { middlewareMode: true, hmr: { server } },
});
app.use(vite.middlewares);

const port = Number(process.env.PORT) || 5173;
server.listen(port, 'localhost', () => console.log(`Buka http://localhost:${port}`));
