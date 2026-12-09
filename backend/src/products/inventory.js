import { db, transaction } from '../database/connection.js'
import { changeStock } from '../database/inventory.js'
import { HttpError } from '../http.js'
import { productById } from './data.js'

export const maxProductStock = 100_000
const pageSize = 20
const movementPage = db.prepare(`
  SELECT movement.id, movement.quantity, movement.reason, movement.note, movement.createdAt, orders.code AS orderCode
  FROM inventory_movements movement
  LEFT JOIN orders ON orders.id = movement.orderId
  WHERE movement.productId = ? AND movement.id < ?
  ORDER BY movement.id DESC LIMIT ?
`)

export function inventory(id, before = Number.MAX_SAFE_INTEGER) {
  const product = productById(id)
  if (!product) throw new HttpError(404, 'Không tìm thấy sản phẩm.')
  const rows = movementPage.all(id, before, pageSize + 1)
  const movements = rows.slice(0, pageSize)
  const { name, sku, stock, version } = product
  return {
    product: { id, name, sku, stock, version },
    movements,
    nextCursor: rows.length > pageSize ? movements.at(-1).id : null,
  }
}

export function adjustInventory(id, { operation, quantity, note, version }) {
  return transaction(() => {
    const product = productById(id)
    if (!product) throw new HttpError(404, 'Không tìm thấy sản phẩm.')
    if (product.version !== version) {
      throw new HttpError(409, 'Tồn kho vừa thay đổi. Kiểm tra số lượng mới rồi thử lại.', 'STOCK_CHANGED')
    }
    const delta = operation === 'out' ? -quantity : quantity
    const stock = product.stock + delta
    if (stock < 0) throw new HttpError(409, 'Số lượng xuất vượt tồn hiện tại.')
    if (delta > 0 && stock > maxProductStock) throw new HttpError(400, 'Tồn sau khi nhập vượt giới hạn 100.000.')
    changeStock(id, delta, 'adjustment', { note })
    return inventory(id)
  })
}
