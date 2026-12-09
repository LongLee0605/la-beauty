import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { adminPassword, demo, secureCookie, sessionSecret } from '../config.js'
import { db } from '../database/connection.js'
import { HttpError, input, limit } from '../http.js'

const cookie = { httpOnly: true, sameSite: 'lax', secure: secureCookie, path: '/api/admin' }
const cookieName = 'la_admin'
const secret = sessionSecret || randomBytes(32).toString('hex')
const duration = 8 * 60 * 60 * 1000
const loginSchema = z.object({ password: z.string().min(1).max(250) })
const saveSession = db.prepare('INSERT INTO admin_sessions (tokenHash, expiresAt) VALUES (?, ?)')
const findSession = db.prepare('SELECT 1 FROM admin_sessions WHERE tokenHash = ? AND expiresAt > ?')
const deleteSession = db.prepare('DELETE FROM admin_sessions WHERE tokenHash = ?')
const expireSessions = db.prepare('DELETE FROM admin_sessions WHERE expiresAt <= ?')

const digest = value => createHmac('sha256', secret).update(value).digest()

function tokenHash(request) {
  const token = request.headers.cookie?.match(/(?:^|;\s*)la_admin=([a-f0-9]{64})(?:;|$)/)?.[1]
  return token ? digest(token).toString('hex') : null
}

function authenticated(request) {
  const hash = tokenHash(request)
  return Boolean(hash && findSession.get(hash, Date.now()))
}

export function adminOnly(request, response, next) {
  if (!authenticated(request)) throw new HttpError(401, 'Vui lòng đăng nhập trang quản trị.')
  next()
}

export const authRoutes = Router()
authRoutes.get('/session', (request, response) => response.json({
  authenticated: authenticated(request),
  demo: demo && !process.env.ADMIN_PASSWORD,
  storefrontUrl: process.env.STOREFRONT_URL || '/',
}))
authRoutes.post('/login', limit(15, 10 * 60000), (request, response) => {
  const { password } = input(loginSchema, request)
  if (!adminPassword) throw new HttpError(503, 'Cửa hàng chưa cấu hình mật khẩu quản trị.')
  if (!timingSafeEqual(digest(password), digest(adminPassword))) throw new HttpError(401, 'Mật khẩu chưa đúng.')
  const previous = tokenHash(request)
  if (previous) deleteSession.run(previous)
  const token = randomBytes(32).toString('hex')
  const now = Date.now()
  expireSessions.run(now)
  saveSession.run(digest(token).toString('hex'), now + duration)
  response.cookie(cookieName, token, { ...cookie, maxAge: duration }).json({ authenticated: true })
})
authRoutes.post('/logout', (request, response) => {
  const hash = tokenHash(request)
  if (hash) deleteSession.run(hash)
  response.clearCookie(cookieName, cookie).json({ authenticated: false })
})
