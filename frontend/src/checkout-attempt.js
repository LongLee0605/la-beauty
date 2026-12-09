const storageKey = 'la-pending-checkout'

function session(operation) {
  try { return operation(sessionStorage) } catch { return null }
}

export function loadAttempt(items) {
  const saved = session(storage => JSON.parse(storage.getItem(storageKey)))
  if (typeof saved?.requestId === 'string') return saved
  const key = 'la-checkout-' + items.map(item => item.id + ':' + item.quantity).sort().join(',')
  const previous = session(storage => {
    const requestId = storage.getItem(key)
    if (!requestId) return null
    storage.setItem(storageKey, JSON.stringify({ requestId }))
    storage.removeItem(key)
    return { requestId }
  })
  return previous
}

export function saveAttempt(attempt) {
  session(storage => {
    if (attempt) storage.setItem(storageKey, JSON.stringify(attempt))
    else storage.removeItem(storageKey)
  })
}

export function newAttempt() {
  // getRandomValues also works when previewing the site over local HTTP.
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  return { requestId: [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-') }
}
