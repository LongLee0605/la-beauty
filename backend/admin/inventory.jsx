import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { shortDate } from '../../shared/commerce.js'
import { field, fieldLabel, formError, primaryButton, secondaryButton } from '../../shared/ui-styles.js'
import { adminRequest } from './api'
import { Blank, Dialog, dialogBody, editorGrid } from './ui'

const reasons = { initial: 'Tồn đầu kỳ', adjustment: 'Điều chỉnh kho', order: 'Đặt hàng', cancellation: 'Hoàn tồn' }

export function Inventory({ id, onClose, onStock }) {
  const [view, setView] = useState(null)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const path = '/products/' + id + '/inventory'

  useEffect(() => {
    const controller = new AbortController()
    adminRequest(path, { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setView(result)
    }).catch(failure => {
      if (!controller.signal.aborted) setError(failure.message)
    })
    return () => controller.abort()
  }, [path])

  async function save(event) {
    event.preventDefault()
    if (working) return
    const form = event.currentTarget
    const fields = new FormData(form)
    setError('')
    setNotice('')
    setWorking(true)
    try {
      const updated = await adminRequest(path, {
        method: 'POST',
        data: { operation: fields.get('operation'), quantity: Number(fields.get('quantity')), note: fields.get('note'), version: view.product.version },
      })
      setView(updated)
      onStock(updated.product)
      setNotice('Đã cập nhật tồn kho và ghi lịch sử.')
      form.reset()
    } catch (failure) {
      setError(failure.message)
      if (failure.code === 'STOCK_CHANGED') {
        try {
          const current = await adminRequest(path)
          setView(current)
          onStock(current.product)
        } catch { /* Keep the conflict visible so the operator can reopen the dialog. */ }
      }
    } finally { setWorking(false) }
  }

  async function loadMore() {
    if (working || !view.nextCursor) return
    setWorking(true)
    setError('')
    try {
      const next = await adminRequest(path + '?before=' + view.nextCursor)
      setView(current => ({ ...current, nextCursor: next.nextCursor, movements: [...current.movements, ...next.movements] }))
    } catch (failure) { setError(failure.message) }
    finally { setWorking(false) }
  }

  return <Dialog title="Nhập xuất kho" wide onClose={() => !working && onClose()}>
    {!view ? <Blank>{error ? <p role="alert">{error}</p> : 'Đang tải tồn kho…'}</Blank> : <div className={dialogBody}>
      <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl bg-mint p-3 text-brand"><div className="min-w-0"><h3 className="text-sm font-bold wrap-anywhere">{view.product.name}</h3><small className="block text-xs text-muted">{view.product.sku}</small></div><strong className="text-sm">{view.product.stock} còn lại</strong></div>
      <form className="grid gap-3" onSubmit={save}>
        <div className={editorGrid}>
          <label className={fieldLabel}>Loại giao dịch<select name="operation" className={field}><option value="in">Nhập kho</option><option value="out">Xuất kho</option></select></label>
          <label className={fieldLabel}>Số lượng<input name="quantity" className={field} type="number" min="1" max="100000" required/></label>
          <label className={fieldLabel + ' col-span-full'}>Lý do điều chỉnh<textarea name="note" className={field + ' resize-y'} rows="2" maxLength={240} placeholder="Ví dụ Nhập bổ sung từ nhà cung cấp" required/></label>
        </div>
        <button className={primaryButton + ' sm:justify-self-start'} disabled={working}>{working ? 'Đang cập nhật…' : 'Lưu biến động kho'}</button>
      </form>
      {notice && <p className="rounded-lg bg-mint px-3 py-2 text-sm text-brand" role="status">{notice}</p>}
      {error && <p className={formError} role="alert">{error}</p>}
      <h3 className="font-bold">Lịch sử tồn kho</h3>
      {view.movements.length ? <ol className="divide-y divide-line">{view.movements.map(movement => <li className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2" key={movement.id}>
        <span className={'inline-flex min-w-12 shrink-0 items-center gap-1 rounded-md p-1.5 text-xs font-semibold tabular-nums ' + (movement.quantity > 0 ? 'bg-mint text-brand' : 'bg-rose-soft text-rose')}>
          {movement.quantity > 0 ? <ArrowDown size={15}/> : <ArrowUp size={15}/>}
          {movement.quantity > 0 ? '+' : ''}{movement.quantity}
        </span>
        <div className="min-w-0 flex-1 basis-32 text-sm wrap-anywhere"><strong>{reasons[movement.reason]}{movement.orderCode ? ' · ' + movement.orderCode : ''}</strong>
          {movement.note && <small className="block text-xs text-muted">{movement.note}</small>}</div>
        <time className="text-xs text-muted" dateTime={movement.createdAt}>{shortDate(new Date(movement.createdAt))}</time>
      </li>)}</ol> : <p className="text-sm text-muted">Chưa có biến động kho.</p>}
      {view.nextCursor && <button className={secondaryButton} onClick={loadMore} disabled={working}>Xem thêm lịch sử</button>}
    </div>}
  </Dialog>
}
