import express from 'express'
import { z } from 'zod'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { adminOnly, authRoutes } from './admin/auth.js'
import { recommend } from './assistant.js'
import { demo, uploadsDir } from './config.js'
import { db } from './database/connection.js'
import { handleError, HttpError, input, limit } from './http.js'
import { adminOrderRoutes, orderRoutes } from './orders/routes.js'
import { catalog, products } from './products/data.js'
import { mediaRoutes } from './products/media.js'
import { adminProductRoutes } from './products/routes.js'
import { adminPromotionRoutes } from './promotions/routes.js'

const backend = fileURLToPath(new URL('../', import.meta.url))
const askSchema = z.object({ messages: z.array(z.string().trim().min(1).max(500)).min(1).max(6) })
const health = db.prepare('SELECT 1 FROM orders LIMIT 1')
const mutations = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

export function createApp() {
  const app = express()
  const trustProxy = Number(process.env.TRUST_PROXY_HOPS ?? 0)
  if (trustProxy > 0) app.set('trust proxy', trustProxy)
  app.disable('x-powered-by')
  app.use((request, response, next) => {
    response.setHeader('X-Content-Type-Options', 'nosniff')
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    next()
  })
  app.use('/api', (request, response, next) => {
    response.setHeader('Cache-Control', 'no-store')
    if (mutations.has(request.method) && request.get('sec-fetch-site') === 'cross-site') {
      throw new HttpError(403, 'Yêu cầu không hợp lệ.')
    }
    next()
  }, express.json({ limit: '64kb' }))

  app.get('/api/health', (request, response) => {
    health.get()
    response.json({ status: 'ok' })
  })
  app.get('/api/catalog', (request, response) => response.json({ ...catalog(), demo }))
  app.use('/api/orders', orderRoutes)
  app.post('/api/assistant', limit(25, 60000), async (request, response) => {
    response.json(await recommend(input(askSchema, request).messages, products()))
  })
  app.use('/api/admin', authRoutes, adminOnly, adminProductRoutes)
  app.use('/api/admin/orders', adminOrderRoutes)
  app.use('/api/admin/promotions', adminPromotionRoutes)
  app.use('/api/admin/media', mediaRoutes)

  app.get(/^\/admin$/, (request, response) => response.redirect(308, '/admin/'))
  app.use('/admin/', express.static(resolve(backend, 'dist-admin')))
  app.use('/media/uploads', express.static(uploadsDir, { maxAge: '7d', immutable: true }))
  app.use('/media', express.static(resolve(backend, 'public/media'), { maxAge: '1d' }))
  app.use('/api', () => { throw new HttpError(404, 'Không tìm thấy API.') })
  app.use(handleError)
  return app
}
