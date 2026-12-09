import { randomUUID } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { Router } from 'express'
import multer from 'multer'
import { uploadsDir } from '../config.js'
import { HttpError } from '../http.js'

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024, files: 1, fields: 0 } })

function imageExtension(buffer) {
  if (buffer.length < 16) return null
  if (buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) return 'jpg'
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png'
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp'
  return null
}

export const mediaRoutes = Router()
mediaRoutes.post('/', upload.single('image'), async (request, response) => {
  const extension = request.file && imageExtension(request.file.buffer)
  if (!extension) throw new HttpError(400, 'Vui lòng chọn ảnh JPG, PNG hoặc WebP.')
  const filename = randomUUID() + '.' + extension
  await writeFile(resolve(uploadsDir, filename), request.file.buffer, { flag: 'wx' })
  response.status(201).json({ image: '/media/uploads/' + filename })
})
