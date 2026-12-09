import { Router } from 'express'
import { HttpError, input } from '../http.js'
import { createPromotion, promotions, updatePromotion } from './data.js'
import { editPromotion, newPromotion, promotionCode } from './schema.js'

export const adminPromotionRoutes = Router()
adminPromotionRoutes.get('/', (request, response) => response.json({ promotions: promotions() }))
adminPromotionRoutes.post('/', (request, response) => response.status(201).json(createPromotion(input(newPromotion, request))))
adminPromotionRoutes.put('/:code', (request, response) => {
  const code = promotionCode.safeParse(request.params.code)
  if (!code.success) throw new HttpError(400, 'Mã ưu đãi không hợp lệ.')
  response.json(updatePromotion(code.data, input(editPromotion, request)))
})
