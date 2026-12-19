import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // amazon-cognito-identity-js expects a Node-style `global`
  define: { global: 'globalThis' },
  server: {
    port: 5173,
    // allow importing ../shared/seed-data.json (used by the mock API)
    fs: { allow: ['..'] },
  },
})
