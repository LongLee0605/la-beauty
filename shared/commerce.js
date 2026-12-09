export const orderStatuses = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao',
  completed: 'Hoàn tất',
  cancelled: 'Đã hủy',
}

export const orderTransitions = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipping', 'cancelled'],
  shipping: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
}

export const maxOrderQuantity = 20
export const maxOrderLines = 40
export const freeShippingMinimum = 399000
export const standardShippingFee = 25000
export const shippingFee = subtotal => subtotal >= freeShippingMinimum ? 0 : standardShippingFee
export const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format
export const shortDate = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
}).format
export const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('đ', 'd')
