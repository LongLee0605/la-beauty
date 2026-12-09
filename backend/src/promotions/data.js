import { db, transaction } from '../database/connection.js'
import { HttpError } from '../http.js'

const withUsage = `
  SELECT p.*, (
    SELECT COUNT(*) FROM orders WHERE promoCode = p.code AND status <> 'cancelled'
  ) AS usageCount FROM promotions p
`
const list = db.prepare(withUsage + ' ORDER BY active DESC, code')
const byCode = db.prepare(withUsage + ' WHERE code = ?')
const insert = db.prepare(`
  INSERT INTO promotions (code, type, amount, minSubtotal, expiresOn, usageLimit, active)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`)
const update = db.prepare(`
  UPDATE promotions SET type = ?, amount = ?, minSubtotal = ?, expiresOn = ?, usageLimit = ?, active = ?,
  version = version + 1 WHERE code = ? AND version = ?
`)
const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' })
const values = p => [p.type, p.amount, p.minSubtotal, p.expiresOn, p.usageLimit, Number(p.active)]

function statusOf(promotion) {
  if (!promotion.active) return 'disabled'
  if (promotion.expiresOn && promotion.expiresOn < localDay.format(new Date())) return 'expired'
  if (promotion.usageLimit !== null && promotion.usageCount >= promotion.usageLimit) return 'used'
  return 'active'
}

const serialize = promotion => ({
  ...promotion, active: Boolean(promotion.active), status: statusOf(promotion),
})

export function promotions() {
  return list.all().map(serialize)
}

export function createPromotion(promotion) {
  return transaction(() => {
    if (byCode.get(promotion.code)) throw new HttpError(409, 'Mã ưu đãi đã tồn tại.')
    insert.run(promotion.code, ...values(promotion))
    return serialize(byCode.get(promotion.code))
  })
}

export function updatePromotion(code, promotion) {
  return transaction(() => {
    if (!byCode.get(code)) throw new HttpError(404, 'Không tìm thấy mã ưu đãi.')
    if (!update.run(...values(promotion), code, promotion.version).changes) {
      throw new HttpError(409, 'Mã ưu đãi vừa thay đổi. Tải lại danh sách rồi mở lại biểu mẫu.')
    }
    return serialize(byCode.get(code))
  })
}

export function discountFor(code, subtotal) {
  if (!code) return 0
  const promotion = byCode.get(code)
  const status = promotion && statusOf(promotion)
  if (status !== 'active') {
    const message = status === 'used' ? 'Mã ưu đãi đã hết lượt sử dụng.' : 'Mã ưu đãi không khả dụng hoặc đã hết hiệu lực.'
    throw new HttpError(409, message, 'PROMOTION_UNAVAILABLE')
  }
  if (subtotal < promotion.minSubtotal) {
    throw new HttpError(409, 'Tiền hàng chưa đạt mức tối thiểu để áp dụng mã ưu đãi.', 'PROMOTION_UNAVAILABLE')
  }
  const discount = promotion.type === 'percent' ? Math.floor(subtotal * promotion.amount / 100) : promotion.amount
  return Math.min(subtotal, discount)
}
