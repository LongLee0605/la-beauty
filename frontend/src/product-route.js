import { useEffect, useState } from 'react'

export const productPath = id => '/san-pham/' + id
const readId = () => Number(location.pathname.match(/^\/san-pham\/([1-9]\d*)\/?$/)?.[1]) || null

export function useProductRoute() {
  const [productId, setProductId] = useState(readId)

  useEffect(() => {
    const sync = () => setProductId(readId())
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  function openProduct(product) {
    if (product.id === productId) return
    history.pushState({ fromStore: true }, '', productPath(product.id) + location.search)
    setProductId(product.id)
  }

  function closeProduct() {
    if (history.state?.fromStore) {
      history.back()
    } else {
      history.replaceState(null, '', '/' + location.search)
      setProductId(null)
    }
  }

  return { productId, openProduct, closeProduct }
}
