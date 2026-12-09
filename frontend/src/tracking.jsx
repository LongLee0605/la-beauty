import { useState } from 'react'
import { PackageCheck } from 'lucide-react'
import { request } from '../../shared/api.js'
import { money, orderStatuses, shortDate } from '../../shared/commerce.js'
import { field, fieldLabel, formError, primaryButton } from '../../shared/ui-styles.js'
import { Overlay, panelScroll } from './ui'

export function Tracking({ initialCode, onClose }) {
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function track(event) {
    event.preventDefault()
    if (pending) return
    const data = Object.fromEntries(new FormData(event.currentTarget))
    setPending(true)
    setError('')
    setResult(null)
    try { setResult(await request('/orders/track', { method: 'POST', data })) }
    catch (failure) { setError(failure.message) }
    finally { setPending(false) }
  }

  return <Overlay title="Tra cứu đơn hàng" icon={PackageCheck} drawer onClose={onClose}>
    <div className={panelScroll + ' space-y-5'}>
      <form className="grid min-w-0 gap-3" onSubmit={track}>
        <label className={fieldLabel}>Mã đơn<input className={field} name="code" required autoCapitalize="characters" maxLength={19} defaultValue={initialCode} placeholder="LA-…"/></label>
        <label className={fieldLabel}>Số điện thoại đặt hàng<input className={field} name="phone" type="tel" required autoComplete="tel" maxLength={20}/></label>
        <button className={primaryButton} disabled={pending}>{pending ? 'Đang tìm đơn…' : 'Tra cứu'}</button>
        {error && <p className={formError} role="alert">{error}</p>}
      </form>
      {result && <section className="space-y-2 rounded-xl border border-line bg-canvas p-3" aria-live="polite">
        <h3 className="font-bold wrap-anywhere">{result.code} · {orderStatuses[result.status]}</h3>
        <p className="text-sm text-muted">Tổng đơn hàng <strong className="text-ink">{money(result.total)}</strong></p>
        <ol className="divide-y divide-line">{result.history.map((event, index) => <li key={event.createdAt + index} className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-2 text-sm">
          <span>{orderStatuses[event.status]}</span><time className="text-muted" dateTime={event.createdAt}>{shortDate(new Date(event.createdAt))}</time>
        </li>)}</ol>
      </section>}
    </div>
  </Overlay>
}
