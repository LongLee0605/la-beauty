import { useEffect, useState } from 'react'
import { catalogSorts, priceBands } from './catalog'

const defaults = { filter: 'home', search: '', sort: 'featured', brand: '', priceBand: '', stockOnly: false, discountedOnly: false }
const keys = { filter: 'category', search: 'q', sort: 'sort', brand: 'brand', priceBand: 'price', stockOnly: 'stock', discountedOnly: 'discount' }

function readFilters() {
  const params = new URLSearchParams(location.search)
  const raw = Object.fromEntries(Object.entries(keys).map(([key, param]) => [key, params.get(param)]))
  const category = raw.filter && /^[a-z0-9-]{1,32}$/.test(raw.filter) ? raw.filter : null
  const values = {
    ...defaults,
    search: raw.search?.trim().slice(0, 120) ?? '',
    brand: raw.brand?.trim().slice(0, 60) ?? '',
    sort: Object.hasOwn(catalogSorts, raw.sort) ? raw.sort : 'featured',
    priceBand: priceBands.some(band => band.id === raw.priceBand) ? raw.priceBand : '',
    stockOnly: raw.stockOnly === '1',
    discountedOnly: raw.discountedOnly === '1',
  }
  const hasFilters = Object.keys(values).some(key => values[key] !== defaults[key])
  return { ...values, filter: category ?? (hasFilters ? 'all' : 'home') }
}

export function useCatalogRoute() {
  const [filters, setFilters] = useState(readFilters)

  useEffect(() => {
    const restore = () => setFilters(readFilters())
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])

  function update(changes, reset = false) {
    const next = { ...(reset ? defaults : readFilters()), ...changes }
    const url = new URL(location.href)
    for (const [key, param] of Object.entries(keys)) {
      if (next[key] === defaults[key]) url.searchParams.delete(param)
      else url.searchParams.set(param, next[key] === true ? '1' : next[key])
    }
    if (url.href !== location.href) history.pushState(history.state, '', url)
    setFilters(next)
  }

  return { filters, update }
}
