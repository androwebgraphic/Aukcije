import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Dostupno s mobitela na istoj Wi-Fi mreži (npr. http://192.168.1.6:5173).
    host: true,
    port: 5173,
    // Dopusti pristup preko Bonjour imena, npr. andreass-Mac-mini.local
    allowedHosts: ['.local'],
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000',
    },
  },
  preview: {
    host: true,
    port: 4173,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000',
    },
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      onwarn(warning, warn) {
        // React libraries (react-bootstrap, framer-motion, ...) ship "use client"
        // directives. They are irrelevant in this client-only Vite app.
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE') {
          return;
        }
        // lottie-web (dependency) uses eval internally; ignore dependency-only eval warnings.
        if (
          warning.code === 'EVAL' &&
          typeof warning.id === 'string' &&
          warning.id.includes('node_modules')
        ) {
          return;
        }
        warn(warning);
      },
    },
  },
});
