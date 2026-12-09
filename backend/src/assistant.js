import { z } from 'zod'
import { normalize } from '../../shared/commerce.js'
import { categories } from './catalog.js'

const topics = [
  ['cleansing', /rua mat|tay trang|lam sach/],
  ['serum', /tinh chat|serum|vitamin c|lam sang/],
  ['sun', /chong nang|spf|tia uv/],
  ['moisture', /kem duong|duong am|cap am|phuc hoi|mat na|toner/],
  ['makeup', /trang diem|son |mascara|phan nuoc|cushion/],
  ['body', /dau goi|duong the|co the|cham soc toc/],
]
const skinTypes = ['da dầu', 'da khô', 'da nhạy cảm', 'da xỉn màu']
const priorities = ['cấp ẩm', 'làm sáng', 'không bóng', 'ceramide', 'vitamin c', 'màu hồng']
const amountPattern = '(\\d{1,3}(?:[.,]\\d{3})+|\\d+(?:[.,]\\d{1,2})?)(?:\\s*(trieu|tr|k|nghin|ngan|dong|vnd|d)\\b)?'
const rangePattern = new RegExp('\\b' + amountPattern + '\\s*(?:den\\b|toi\\b|[-–—])\\s*' + amountPattern + '\\b')
const singlePattern = new RegExp('\\b' + amountPattern + '\\b', 'g')
const intentSchema = z.object({
  category: z.enum(categories.map(item => item.id)).nullable(),
  budget: z.number().int().positive().max(50000000).nullable(),
  priorities: z.array(z.string().max(35)).max(8),
})

function toVnd(digits, unit) {
  const multiplier = unit === 'trieu' || unit === 'tr' ? 1000000 : ['k', 'nghin', 'ngan'].includes(unit) ? 1000 : 1
  const number = multiplier === 1 || /^[\d]+(?:[.,]\d{3})+$/.test(digits)
    ? Number(digits.replace(/[.,]/g, ''))
    : Number(digits.replace(',', '.'))
  const amount = Math.round(number * multiplier)
  return amount > 0 && amount <= 50000000 ? amount : null
}

function budgetIn(message) {
  if (/khong (?:gioi han|han che) (?:gia|ngan sach)|bo (?:gioi han|loc) (?:gia|ngan sach)|bat ky muc gia/.test(message)) {
    return { min: null, max: null }
  }
  const range = message.match(rangePattern)
  if (range) {
    const [, left, leftUnit, right, rightUnit] = range
    const min = toVnd(left, leftUnit ?? (Number(left) < 1000 ? rightUnit : undefined))
    const max = toVnd(right, rightUnit ?? (Number(right) < 1000 ? leftUnit : undefined))
    if (min && max && (leftUnit || rightUnit || (min >= 1000 && max >= 1000))) return { min, max }
  }
  for (const match of message.matchAll(singlePattern)) {
    const [, digits, unit] = match
    const prefix = message.slice(0, match.index)
    const amount = toVnd(digits, unit)
    if (!amount || (!unit && (amount < 1000 || !/(?:duoi|toi da|ngan sach|tam|tu|tren|gia|den)\s*$/.test(prefix) && !/[.,]\d{3}\b/.test(digits)))) continue
    if (/(?:tren|tu)\s*$/.test(prefix)) return { min: amount, max: null, minExclusive: /tren\s*$/.test(prefix) }
    return { min: null, max: amount, maxExclusive: /(?:duoi|nho hon)\s*$/.test(prefix) }
  }
  return null
}

function readIntent(messages) {
  const newestFirst = messages.map(normalize).reverse()
  const category = newestFirst.map(message => topics.find(([, pattern]) => pattern.test(message))?.[0]).find(Boolean) ?? null
  const budget = newestFirst.map(budgetIn).find(Boolean) ?? null
  const latestSkin = newestFirst.map(message => skinTypes.filter(word => message.includes(normalize(word)))).find(words => words.length) ?? []
  const preferences = priorities.filter(word => newestFirst.some(message => message.includes(normalize(word))))
  return { category, budget, priorities: [...latestSkin, ...preferences] }
}

async function modelIntent(messages) {
  if (!process.env.OPENAI_API_KEY) return null
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.OPENAI_API_KEY },
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'Extract Vietnamese shopping intent only and answer with JSON keys category, budget, priorities. category is null or one of: ' +
            categories.map(item => item.id + ' (' + item.name + ')').join(', ') +
            '. budget is a maximum integer in VND or null if unspecified. priorities is an array of short Vietnamese keywords. New requirements override old ones. Do not propose products or give medical advice.' },
          ...messages.map(content => ({ role: 'user', content })),
        ],
      }),
    })
    if (!response.ok) return null
    const body = await response.json()
    const parsed = intentSchema.safeParse(JSON.parse(body.choices[0].message.content))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export async function recommend(messages, products) {
  const rules = readIntent(messages)
  const model = await modelIntent(messages)
  const category = rules.category ?? model?.category
  const { min, max, minExclusive, maxExclusive } = rules.budget ?? { min: null, max: model?.budget }
  const explicitSkin = rules.priorities.some(word => skinTypes.includes(word))
  const modelNeeds = (model?.priorities ?? []).filter(word => !explicitSkin || !skinTypes.some(type => normalize(word).includes(normalize(type))))
  const needs = [...new Set([...modelNeeds, ...rules.priorities])]
  const mode = model ? 'ai' : 'catalog'
  const money = value => new Intl.NumberFormat('vi-VN').format(value) + ' ₫'
  const priceText = min && max ? ' từ ' + money(min) + ' đến ' + money(max)
    : min ? (minExclusive ? ' trên ' : ' từ ') + money(min)
      : max ? (maxExclusive ? ' dưới ' : ' tối đa ') + money(max) : ''
  if (min && max && min > max) {
    return { mode, text: 'Mức giá thấp nhất đang cao hơn mức tối đa. Bạn muốn tìm trong khoảng giá nào?', recommendations: [] }
  }
  if (!category && !min && !max && !needs.length) {
    return { mode, text: 'Bạn đang tìm sản phẩm cho bước nào, chẳng hạn làm sạch, dưỡng ẩm hay chống nắng? Bạn có thể cho mình biết loại da và ngân sách.', recommendations: [] }
  }
  const ranked = products
    .filter(product => product.stock > 0 && (!category || product.category === category) &&
      (!min || (minExclusive ? product.price > min : product.price >= min)) &&
      (!max || (maxExclusive ? product.price < max : product.price <= max)))
    .map(product => ({
      product,
      matches: needs.filter(need => normalize(product.tags + ' ' + product.name).includes(normalize(need))),
    }))
    .sort((a, b) => b.matches.length - a.matches.length || Number(b.product.featured) - Number(a.product.featured) || a.product.price - b.product.price)
    .slice(0, 3)
  if (!ranked.length) {
    return { mode, text: `Hiện cửa hàng chưa có sản phẩm còn hàng${priceText} cho yêu cầu này. Bạn có muốn đổi danh mục hoặc điều chỉnh ngân sách?`, recommendations: [] }
  }
  return {
    mode,
    text: `Mình tìm được ${ranked.length} lựa chọn còn hàng${priceText}. Bạn có thể mở từng sản phẩm để xem dung tích và cách dùng.`,
    recommendations: ranked.map(({ product, matches }) => ({
      product, reason: matches.length ? 'Phù hợp tiêu chí: ' + matches.join(', ') : categories.find(item => item.id === product.category).name,
    })),
  }
}
