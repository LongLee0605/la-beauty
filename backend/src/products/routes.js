import { Router } from 'express'
import { z } from 'zod'
import { categories } from '../catalog.js'
import { HttpError, input, requiredText } from '../http.js'
import { catalog, saveProduct, setProductActive } from './data.js'
import { adjustInventory, inventory, maxProductStock } from './inventory.js'

const productSchema = z.object({
  sku: requiredText('mã SKU', 35).regex(/^[A-Za-z0-9_-]+$/, 'Mã SKU chỉ gồm chữ Latin, số, dấu gạch và gạch dưới.'),
  name: requiredText('tên sản phẩm', 140), brand: requiredText('thương hiệu', 60),
  category: z.enum(categories.map(category => category.id)),
  price: z.number().int().positive('Giá bán phải lớn hơn 0.').max(50000000),
  originalPrice: z.number().int().min(0).max(50000000), stock: z.number().int().min(0).max(maxProductStock),
  image: z.string().max(400).refine(value => value === '' || /^\/media\/(?:uploads\/)?[a-z0-9_-]+\.(?:webp|png|jpg)$/i.test(value), 'Hãy chọn ảnh sản phẩm hợp lệ.'),
  size: z.string().trim().max(35), tags: z.string().trim().max(280), description: z.string().trim().max(2000),
  active: z.boolean(), featured: z.boolean(),
  version: z.number().int().positive().optional(),
}).refine(value => !value.originalPrice || value.originalPrice > value.price, {
  path: ['originalPrice'], message: 'Giá gốc phải cao hơn giá bán.',
})
const statusSchema = z.object({ active: z.boolean(), version: z.number().int().positive() })
const inventorySchema = z.object({
  operation: z.enum(['in', 'out']),
  quantity: z.number().int().min(1).max(maxProductStock),
  note: requiredText('lý do điều chỉnh', 240),
  version: z.number().int().positive(),
})
const cursorSchema = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().positive())

function idOf(request) {
  const id = Number(request.params.id)
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'Mã sản phẩm không hợp lệ.')
  return id
}

function sendProduct(response, saved) {
  if (!saved) throw new HttpError(404, 'Không tìm thấy sản phẩm.')
  response.json(saved)
}

export const adminProductRoutes = Router()
adminProductRoutes.get('/catalog', (request, response) => response.json(catalog(true)))
adminProductRoutes.post('/products', (request, response) => response.status(201).json(saveProduct(input(productSchema, request))))
adminProductRoutes.put('/products/:id', (request, response) => {
  const id = idOf(request)
  const product = input(productSchema, request)
  if (!product.version) throw new HttpError(400, 'Vui lòng tải lại sản phẩm trước khi chỉnh sửa.')
  sendProduct(response, saveProduct(product, id))
})
adminProductRoutes.patch('/products/:id/status', (request, response) => {
  sendProduct(response, setProductActive(idOf(request), input(statusSchema, request)))
})
adminProductRoutes.get('/products/:id/inventory', (request, response) => {
  const cursor = cursorSchema.optional().safeParse(request.query.before)
  if (!cursor.success) throw new HttpError(400, 'Mốc lịch sử tồn kho không hợp lệ.')
  response.json(inventory(idOf(request), cursor.data))
})
adminProductRoutes.post('/products/:id/inventory', (request, response) => {
  response.json(adjustInventory(idOf(request), input(inventorySchema, request)))
})
