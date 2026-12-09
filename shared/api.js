export async function request(path, { method = 'GET', data, signal } = {}) {
  const isForm = data instanceof FormData
  let response
  try {
    response = await fetch('/api' + path, {
      method, signal,
      body: isForm ? data : data === undefined ? undefined : JSON.stringify(data),
      headers: data !== undefined && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error('Kết nối gián đoạn. Vui lòng thử lại.', { cause: error })
  }
  const result = await response.json().catch(() => null)
  if (!response.ok || result === null) {
    const error = new Error(result?.error || 'Kết nối gián đoạn. Vui lòng thử lại.')
    error.status = response.status
    error.code = result?.code
    throw error
  }
  return result
}
