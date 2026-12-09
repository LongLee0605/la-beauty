import { resolve } from 'node:path'

export const dataDir = resolve(process.env.DATA_DIR || './data')
export const databaseFile = resolve(dataDir, 'store.sqlite')
export const uploadsDir = resolve(dataDir, 'uploads')
export const demo = process.env.DEMO_MODE === 'true'
export const seedDemo = (process.env.SEED_DEMO || String(demo)) === 'true'
export const adminPassword = process.env.ADMIN_PASSWORD || (demo ? 'labeauty-demo' : '')
export const sessionSecret = process.env.SESSION_SECRET
export const secureCookie = process.env.COOKIE_SECURE === 'true'

export function validateProduction() {
  if (demo || process.env.NODE_ENV !== 'production') return
  if (adminPassword.length < 12 || (sessionSecret?.length ?? 0) < 32 || !secureCookie) {
    throw new Error('Production yêu cầu ADMIN_PASSWORD từ 12 ký tự, SESSION_SECRET từ 32 ký tự và COOKIE_SECURE=true.')
  }
}
