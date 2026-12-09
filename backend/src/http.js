import { rateLimit } from 'express-rate-limit'
import multer from 'multer'
import { z } from 'zod'

export class HttpError extends Error {
  constructor(status, message, code) {
    super(message)
    this.status = status
    this.code = code
  }
}

export const limit = (max, windowMs) => rateLimit({
  limit: max, windowMs, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.' },
})

export function input(schema, request) {
  const result = schema.safeParse(request.body)
  if (result.success) return result.data
  throw new HttpError(400, result.error.issues[0]?.message || 'Dữ liệu không hợp lệ.')
}

export const requiredText = (label, max) => z.string().trim()
  .min(1, 'Vui lòng nhập ' + label + '.').max(max, label + ' quá dài.')

export function handleError(error, request, response, next) {
  if (response.headersSent) return next(error)
  if (error instanceof HttpError) return response.status(error.status).json({ error: error.message, code: error.code })
  if (error.code === 'LIMIT_FILE_SIZE') return response.status(413).json({ error: 'Ảnh tối đa 4 MB.' })
  if (error instanceof multer.MulterError) return response.status(400).json({ error: 'Chỉ có thể tải một ảnh mỗi lần.' })
  if (error.message.includes('UNIQUE constraint failed: products.sku')) return response.status(409).json({ error: 'Mã SKU đã được sử dụng.' })
  const status = error.status >= 400 && error.status < 500 ? error.status : 500
  if (status === 500) console.error(error)
  response.status(status).json({ error: status === 400 ? 'Dữ liệu không hợp lệ.' : 'Có lỗi xảy ra. Vui lòng thử lại.' })
}
