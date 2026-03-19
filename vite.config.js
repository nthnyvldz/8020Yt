import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Optional dev proxy: when `VITE_DEV_N8N_WEBHOOK` is set locally,
// proxy `/api/submit` to that webhook from the dev server (avoids CORS).
export default defineConfig(({ mode }) => {
  // Use Vite's loadEnv so `.env` values are correctly available during config
  const env = loadEnv(mode, process.cwd())
  const devWebhook = env.VITE_DEV_N8N_WEBHOOK || ''
  const server = {}

  if (devWebhook) {
    try {
      const u = new URL(devWebhook)
      server.proxy = {
        // Proxy the client POST `/api/submit` to the webhook origin/path server-side.
        '/api/submit': {
          target: u.origin,
          changeOrigin: true,
          secure: true,
          rewrite: (path) => u.pathname,
        },
      }
      console.log('[vite] dev proxy enabled for /api/submit ->', devWebhook)
    } catch (err) {
      // If the URL is invalid, don't enable the proxy.
      console.warn('[vite] VITE_DEV_N8N_WEBHOOK is invalid:', err.message)
    }
  }

  return {
    plugins: [react()],
    server,
  }
})
