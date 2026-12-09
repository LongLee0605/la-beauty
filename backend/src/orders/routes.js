import { Router } from 'express'
import { z } from 'zod'
import { maxOrderLines, maxOrderQuantity, orderStatuses } from '../../../shared/commerce.js'
import { HttpError, input, limit, requiredText } from '../http.js'
import { promotionCode } from '../promotions/schema.js'
import { changeOrderStatus, createOrder, normalizePhone, orderDetails, orders, quoteOrder, recoverOrder, trackOrder } from './data.js'

const requestId = z.uuid().transform(value => value.toLowerCase())
const phone = z.string().trim().max(20).refine(value => /^0\d{9}$/.test(normalizePhone(value)), 'Số điện thoại Việt Nam không hợp lệ.')
const orderCode = z.string().trim().toUpperCase().regex(/^LA-(?:[0-9A-F]{12}|[0-9A-F]{16})$/, 'Mã đơn hàng không hợp lệ.')
const quoteSchema = z.object({
  items: z.array(z.object({
    productId: z.number().int().positive(),
    quantity: z.number().int().min(1).max(maxOrderQuantity),
    expectedPrice: z.number().int().positive().max(50000000),
  })).min(1).max(maxOrderLines),
  promoCode: promotionCode.nullable().default(null),
})
const orderSchema = quoteSchema.extend({
  requestId,
  name: requiredText('họ tên', 80),
  phone,
  address: requiredText('địa chỉ', 240).min(8, 'Vui lòng nhập địa chỉ cụ thể.'),
  note: z.string().trim().max(280).default(''),
  expectedDiscount: z.number().int().nonnegative().default(0),
})
const trackingSchema = z.object({ code: orderCode, phone })
const recoverySchema = z.object({ requestId })
const statusSchema = z.object({ status: z.enum(Object.keys(orderStatuses)), version: z.number().int().positive() })

function sendOrder(response, order) {
  if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng với thông tin này.')
  response.json(order)
}

export const orderRoutes = Router()
orderRoutes.post('/quote', limit(30, 60000), (request, response) => response.json(quoteOrder(input(quoteSchema, request))))
orderRoutes.post('/', limit(25, 60000), (request, response) => {
  const { created, order } = createOrder(input(orderSchema, request))
  response.status(created ? 201 : 200).json(order)
})
orderRoutes.post('/track', limit(20, 60000), (request, response) => {
  const query = input(trackingSchema, request)
  sendOrder(response, trackOrder(query.code, query.phone))
})
orderRoutes.post('/recover', limit(20, 60000), (request, response) => {
  sendOrder(response, recoverOrder(input(recoverySchema, request).requestId))
})

export const adminOrderRoutes = Router()
adminOrderRoutes.get('/', (request, response) => response.json({ orders: orders() }))
adminOrderRoutes.get('/:code', (request, response) => sendOrder(response, orderDetails(request.params.code)))
adminOrderRoutes.patch('/:code/status', (request, response) => {
  sendOrder(response, changeOrderStatus(request.params.code, input(statusSchema, request)))
})
