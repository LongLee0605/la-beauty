import { z } from 'zod'

export const promotionCode = z.string().trim().toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9_-]{2,19}$/, 'Mã ưu đãi gồm 3–20 ký tự (chữ, số, dấu gạch).')

const settings = z.object({
  type: z.enum(['fixed', 'percent']),
  amount: z.number().int().min(1).max(50_000_000),
  minSubtotal: z.number().int().min(0).max(50_000_000),
  expiresOn: z.iso.date().nullable(),
  usageLimit: z.number().int().min(1).max(1_000_000).nullable(),
  active: z.boolean(),
})

function amountIsValid(promotion) {
  return promotion.type !== 'percent' || promotion.amount <= 100
}

const amountError = { path: ['amount'], message: 'Mức giảm theo phần trăm tối đa là 100%.' }
export const newPromotion = settings.extend({ code: promotionCode }).refine(amountIsValid, amountError)
export const editPromotion = settings.extend({ version: z.number().int().positive() }).refine(amountIsValid, amountError)
