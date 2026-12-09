import { normalize } from '../../shared/commerce.js'

const skin = ['cleansing', 'serum', 'sun', 'moisture']
export const priceBands = [
  { id: 'under200', label: 'Dưới 200.000 ₫', matches: price => price < 200000 },
  { id: '200to300', label: '200.000–300.000 ₫', matches: price => price >= 200000 && price <= 300000 },
  { id: 'over300', label: 'Trên 300.000 ₫', matches: price => price > 300000 },
]
export const catalogSorts = {
  featured: 'Nổi bật', new: 'Mới nhất', low: 'Giá thấp đến cao', high: 'Giá cao đến thấp', rating: 'Đánh giá cao',
}

export function catalogResults({ products, categories }, { filter, search, stockOnly, brand, priceBand, sort, discountedOnly }) {
  const words = search ? normalize(search).split(/\s+/) : []
  const matchesPrice = priceBands.find(band => band.id === priceBand)?.matches
  const productMatches = products.filter(product => {
    if (words.length) {
      const text = normalize([product.name, product.brand, product.tags, product.sku].join(' '))
      if (!words.every(word => text.includes(word))) return false
    }
    if (brand && product.brand !== brand) return false
    if (stockOnly && product.stock < 1) return false
    if (discountedOnly && product.originalPrice <= product.price) return false
    if (matchesPrice && !matchesPrice(product.price)) return false
    if (filter === 'home') return product.featured
    if (filter === 'skin') return skin.includes(product.category)
    if (filter === 'sale') return product.originalPrice > product.price
    if (filter === 'all' || filter === 'brands') return true
    return product.category === filter
  }).sort((a, b) => {
    if (sort === 'low') return a.price - b.price
    if (sort === 'high') return b.price - a.price
    if (sort === 'new') return b.id - a.id
    if (sort === 'rating') return b.rating - a.rating || a.id - b.id
    return Number(b.featured) - Number(a.featured) || a.id - b.id
  })
  const title = search ? 'Kết quả tìm kiếm' : (
    { home: 'Sản phẩm nổi bật', all: 'Tất cả sản phẩm', skin: 'Chăm sóc da', brands: 'Mua theo thương hiệu', sale: 'Ưu đãi đang có' }[filter] ||
      categories.find(category => category.id === filter)?.name || 'Sản phẩm'
  )
  return { productMatches, title }
}
