import { seedProducts } from '../catalog.js'
import { seedDemo } from '../config.js'
import { db, transaction } from '../database/connection.js'
import { recordStock } from '../database/inventory.js'
import { HttpError } from '../http.js'

const fields = ['sku', 'name', 'brand', 'category', 'price', 'originalPrice', 'stock', 'image', 'size', 'tags', 'description', 'active', 'featured', 'rating']
const insert = db.prepare(`INSERT INTO products (${fields.join(', ')}) VALUES (${fields.map(() => '?').join(', ')})`)
const update = db.prepare(`UPDATE products SET ${fields.map(field => field + ' = ?').join(', ')}, version = version + 1 WHERE id = ? AND version = ?`)
const updateStatus = db.prepare('UPDATE products SET active = ?, version = version + 1 WHERE id = ? AND version = ? RETURNING *')
const findProduct = db.prepare('SELECT * FROM products WHERE id = ?')
const listCategories = db.prepare('SELECT id, name, image FROM categories ORDER BY position')
const listProducts = db.prepare('SELECT * FROM products ORDER BY id DESC')
const listActive = db.prepare('SELECT * FROM products WHERE active = 1 ORDER BY featured DESC, id')
const toRow = product => fields.map(field => typeof product[field] === 'boolean' ? Number(product[field]) : product[field])
const fromRow = product => ({ ...product, active: Boolean(product.active), featured: Boolean(product.featured) })

if (seedDemo) {
  transaction(() => {
    if (db.prepare('SELECT 1 FROM products LIMIT 1').get()) return
    for (const product of seedProducts) {
      const { lastInsertRowid } = insert.run(...toRow(product))
      recordStock(Number(lastInsertRowid), product.stock, 'initial')
    }
  })
}

export function products(all = false) {
  return (all ? listProducts : listActive).all().map(fromRow)
}

export function catalog(all = false) {
  return { categories: listCategories.all(), products: products(all) }
}

export function productById(id) {
  return findProduct.get(id)
}

export function saveProduct(product, id) {
  return transaction(() => {
    const current = id ? productById(id) : null
    if (id && !current) return null
    const values = toRow({ ...product, rating: current?.rating ?? 0 })
    if (current) {
      if (!update.run(...values, id, product.version).changes) {
        throw new HttpError(409, 'Sản phẩm vừa thay đổi. Tải lại danh sách trước khi chỉnh sửa.')
      }
    } else {
      id = Number(insert.run(...values).lastInsertRowid)
    }
    recordStock(id, product.stock - (current?.stock ?? 0), current ? 'adjustment' : 'initial')
    return fromRow(productById(id))
  })
}

export function setProductActive(id, { active, version }) {
  const updated = updateStatus.get(Number(active), id, version)
  if (updated) return fromRow(updated)
  if (!productById(id)) return null
  throw new HttpError(409, 'Sản phẩm vừa thay đổi. Tải lại danh sách trước khi đổi trạng thái.')
}
