// vite.config.js
// -----------------------------------------------------------------------
// Purpose: Vite build/dev-server configuration for the client.
//   - @vitejs/plugin-react: enables JSX + Fast Refresh
//   - @tailwindcss/vite: Tailwind CSS v4's official Vite integration
//     (no separate postcss.config.js or tailwind.config.js needed)
//   - server.proxy: forwards "/api" and "/socket.io" calls made from the
//     browser during `npm run dev` to the backend on port 5000, so the
//     frontend can call relative paths like "/api/auth/login" without
//     hardcoding "http://localhost:5000" everywhere.
// -----------------------------------------------------------------------
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:5000',
        ws: true,
      },
    },
  },
})
