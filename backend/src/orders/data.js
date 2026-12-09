import { randomBytes } from 'node:crypto'
import { maxOrderQuantity, orderTransitions, shippingFee } from '../../../shared/commerce.js'
import { db, transaction } from '../database/connection.js'
import { changeStock } from '../database/inventory.js'
import { HttpError } from '../http.js'
import { productById } from '../products/data.js'
import { discountFor } from '../promotions/data.js'

const byCode = db.prepare('SELECT * FROM orders WHERE code = ?')
const byRequest = db.prepare('SELECT * FROM orders WHERE requestId = ?')
const byCustomer = db.prepare('SELECT * FROM orders WHERE code = ? AND phone = ?')
const byNewest = db.prepare('SELECT code, name, phone, createdAt, total, status FROM orders ORDER BY id DESC')
const itemRows = db.prepare('SELECT productId, name, quantity, price FROM order_items WHERE orderId = ? ORDER BY productId')
const eventRows = db.prepare('SELECT status, createdAt FROM order_status_events WHERE orderId = ? ORDER BY version')
const insertOrder = db.prepare(`
  INSERT INTO orders (code, requestId, name, phone, address, note, subtotal, shipping, total, createdAt, promoCode, discount)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *
`)
const insertItem = db.prepare('INSERT INTO order_items (orderId, productId, name, quantity, price) VALUES (?, ?, ?, ?, ?)')
const insertEvent = db.prepare('INSERT INTO order_status_events (orderId, version, status, createdAt) VALUES (?, ?, ?, ?)')
const updateStatus = db.prepare('UPDATE orders SET status = ?, version = version + 1 WHERE id = ? RETURNING *')

export const normalizePhone = value => value.replace(/\D/g, '').replace(/^84(?=\d{9}$)/, '0')

function receipt(order) {
  const { code, subtotal, shipping, total, status, createdAt, promoCode, discount } = order
  return { code, subtotal, shipping, total, status, createdAt, promoCode, discount, items: itemRows.all(order.id) }
}

function details(order) {
  const { name, phone, address, note, version } = order
  return { ...receipt(order), name, phone, address, note, version, history: eventRows.all(order.id) }
}

function requestedItems(items) {
  const combined = new Map()
  for (const item of items) {
    const previous = combined.get(item.productId)
    if (previous && previous.expectedPrice !== item.expectedPrice) {
      throw new HttpError(409, 'Giá sản phẩm chưa nhất quán. Vui lòng cập nhật giỏ hàng.')
    }
    combined.set(item.productId, { ...item, quantity: item.quantity + (previous?.quantity ?? 0) })
  }
  return [...combined.values()].sort((left, right) => left.productId - right.productId)
}

function confirmRetry(existing, customer, requested, promoCode, expectedDiscount) {
  const saved = receipt(existing)
  const sameCustomer = Object.keys(customer).every(field => customer[field] === existing[field])
  const sameItems = saved.items.length === requested.length && saved.items.every((item, index) => {
    const current = requested[index]
    return item.productId === current.productId && item.quantity === current.quantity && item.price === current.expectedPrice
  })
  if (!sameCustomer || !sameItems || existing.promoCode !== promoCode || existing.discount !== expectedDiscount) {
    throw new HttpError(409, 'Đơn trước đã được lưu với thông tin khác. Hãy kiểm tra đơn đã tạo.', 'ORDER_REQUEST_CONFLICT')
  }
  return { created: false, order: saved }
}

function priceOrder(requested, promoCode) {
  const lines = requested.map(({ productId, quantity, expectedPrice }) => {
    const product = productById(productId)
    if (!product?.active) throw new HttpError(409, 'Một sản phẩm đã ngừng bán.')
    if (quantity > maxOrderQuantity || quantity > product.stock) {
      throw new HttpError(409, `Số lượng tồn của “${product.name}” đã thay đổi.`)
    }
    if (product.price !== expectedPrice) {
      throw new HttpError(409, `Giá “${product.name}” vừa thay đổi. Kiểm tra lại tổng tiền trước khi xác nhận.`)
    }
    return { productId, name: product.name, price: product.price, quantity }
  })
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0)
  const shipping = shippingFee(subtotal)
  const discount = discountFor(promoCode, subtotal)
  return { lines, subtotal, shipping, discount, total: subtotal + shipping - discount }
}

export function quoteOrder({ items, promoCode }) {
  const { subtotal, shipping, discount, total } = priceOrder(requestedItems(items), promoCode)
  return { promoCode, subtotal, shipping, discount, total }
}

export function createOrder({ requestId, name, phone, address, note, items, promoCode = null, expectedDiscount = 0 }) {
  const customer = { name, phone: normalizePhone(phone), address, note }
  const requested = requestedItems(items)
  return transaction(() => {
    const existing = byRequest.get(requestId)
    if (existing) return confirmRetry(existing, customer, requested, promoCode, expectedDiscount)
    const { lines, subtotal, shipping, discount, total } = priceOrder(requested, promoCode)
    if (discount !== expectedDiscount) {
      throw new HttpError(409, 'Mức giảm vừa thay đổi. Kiểm tra lại mã ưu đãi trước khi xác nhận.', 'PROMOTION_CHANGED')
    }
    const code = 'LA-' + randomBytes(8).toString('hex').toUpperCase()
    const createdAt = new Date().toISOString()
    const order = insertOrder.get(code, requestId, name, customer.phone, address, note, subtotal, shipping, total, createdAt, promoCode, discount)
    insertEvent.run(order.id, order.version, order.status, createdAt)
    for (const line of lines) {
      insertItem.run(order.id, line.productId, line.name, line.quantity, line.price)
      changeStock(line.productId, -line.quantity, 'order', { orderId: order.id })
    }
    return { created: true, order: receipt(order) }
  })
}

export function recoverOrder(requestId) {
  const order = byRequest.get(requestId)
  return order ? receipt(order) : null
}

export function trackOrder(code, phone) {
  const order = byCustomer.get(code, normalizePhone(phone))
  if (!order) return null
  const { status, total } = order
  return { code, status, total, history: eventRows.all(order.id) }
}

export function orders() {
  return byNewest.all()
}

export function orderDetails(code) {
  const order = byCode.get(code)
  return order ? details(order) : null
}

export function changeOrderStatus(code, { status, version }) {
  return transaction(() => {
    const current = byCode.get(code)
    if (!current) return null
    if (current.version !== version || !orderTransitions[current.status].includes(status)) {
      throw new HttpError(409, 'Trạng thái đơn đã thay đổi hoặc thao tác không còn khả dụng. Hãy tải lại đơn.')
    }
    const order = updateStatus.get(status, current.id)
    insertEvent.run(order.id, order.version, status, new Date().toISOString())
    if (status === 'cancelled') {
      for (const item of itemRows.all(order.id)) changeStock(item.productId, item.quantity, 'cancellation', { orderId: order.id })
    }
    return details(order)
  })
}
