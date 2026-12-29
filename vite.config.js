import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Runs the chat function and the booking API during `npm run dev`; on Vercel they are serverless functions.
const devApi = (env) => ({
  name: 'dev-api',
  configureServer(server) {
    for (const [k, v] of Object.entries(env)) if (/^(GROQ|LLM|GOOGLE|BOOKING)_/.test(k) && v) process.env[k] = v
    const name = 'chat'
    server.middlewares.use(`/api/${name}`, async (req, res) => {
      const handler = (await server.ssrLoadModule(`/api/${name}.js`))[req.method]
      if (!handler) { res.statusCode = 405; return res.end() }
      const chunks = []
      for await (const c of req) chunks.push(c)
      const headers = Object.fromEntries(['host', 'origin', 'content-type'].filter((h) => req.headers[h]).map((h) => [h, req.headers[h]]))
      const out = await handler(new Request(`http://${req.headers.host}/api/${name}`, { method: req.method, headers, body: chunks.length ? Buffer.concat(chunks) : undefined }))
      res.writeHead(out.status, Object.fromEntries(out.headers))
      try { for await (const c of out.body) res.write(c); res.end() } catch { res.destroy() } // client sees a cut stream
    })
    server.middlewares.use(async (req, res, next) => {
      if (!req.url.startsWith('/api/booking')) return next()
      const { app } = await server.ssrLoadModule('/server/booking/bookingRoutes.js')
      app(req, res, next)
    })
  },
})

export default defineConfig(({ mode }) => ({
  plugins: [react(), devApi(loadEnv(mode, process.cwd(), ''))],
  build: {
    // Vendor chunks cache across deploys, so repeat visits only refetch app code.
    rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom'], motion: ['framer-motion'], icons: ['lucide-react'] } } },
  },
}))
