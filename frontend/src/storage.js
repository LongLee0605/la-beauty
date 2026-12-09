import { useEffect, useState } from 'react'

export function useStored(key, fallback) {
  const storageKey = 'la-' + key
  const [state, setState] = useState(() => {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey))
      if (Array.isArray(fallback)) return Array.isArray(value) ? value : fallback
      return value && typeof value === 'object' && !Array.isArray(value) ? value : fallback
    } catch { return fallback }
  })
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(state)) } catch { /* The cart remains available in this tab. */ }
  }, [storageKey, state])
  return [state, setState]
}
