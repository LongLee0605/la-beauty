import { db } from './connection.js'

const insertMovement = db.prepare(`
  INSERT INTO inventory_movements (productId, orderId, quantity, reason, createdAt, note)
  VALUES (?, ?, ?, ?, ?, ?)
`)
const updateStock = db.prepare('UPDATE products SET stock = stock + ?, version = version + 1 WHERE id = ?')

export function recordStock(productId, quantity, reason, { orderId = null, note = '' } = {}) {
  if (quantity) insertMovement.run(productId, orderId, quantity, reason, new Date().toISOString(), note)
}

export function changeStock(productId, quantity, reason, options) {
  updateStock.run(quantity, productId)
  recordStock(productId, quantity, reason, options)
}
