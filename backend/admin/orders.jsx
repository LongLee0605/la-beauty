import { useEffect, useState } from 'react'
import { money, normalize, orderStatuses, orderTransitions, shortDate } from '../../shared/commerce.js'
import { field, fieldLabel, formError, primaryButton, secondaryButton } from '../../shared/ui-styles.js'
import { adminRequest } from './api'
import { Blank, Dialog, dialogBody, filterField, ListSearch, listFooter, ResponsiveTable, StatusPill, surface, toolbar } from './ui'

function OrderStatus({ status }) {
  const tones = { pending: 'muted', confirmed: 'active', shipping: 'shipping', completed: 'active', cancelled: 'cancelled' }
  return <StatusPill tone={tones[status]}>{orderStatuses[status]}</StatusPill>
}

export function OrderList({ orders, onOpen }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const term = normalize(query.trim())
  const shown = orders.filter(order => (!status || order.status === status) &&
    normalize([order.code, order.name, order.phone].join(' ')).includes(term))
  const columns = [
    { label: 'Mã đơn', render: order => <strong>{order.code}</strong> },
    { label: 'Khách hàng', render: order => <><strong className="block">{order.name}</strong><small className="block text-xs text-muted">{order.phone}</small></> },
    { label: 'Ngày tạo', render: order => shortDate(new Date(order.createdAt)) },
    { label: 'Tổng tiền', className: 'font-semibold tabular-nums', render: order => money(order.total) },
    { label: 'Trạng thái', render: order => <OrderStatus status={order.status}/> },
    { label: 'Thao tác', action: true, render: order => <button className={secondaryButton} onClick={() => onOpen(order.code)}>Xử lý đơn</button> },
  ]
  return <section className={surface}>
    <div className={toolbar}>
      <ListSearch label="Tìm đơn hàng" placeholder="Mã đơn, khách hàng, số điện thoại…" value={query} onChange={event => setQuery(event.target.value)}/>
      <select className={filterField} aria-label="Lọc trạng thái đơn" value={status} onChange={event => setStatus(event.target.value)}>
        <option value="">Mọi trạng thái</option>{Object.entries(orderStatuses).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </div>
    {shown.length ? <ResponsiveTable label="Đơn hàng" columns={columns} items={shown} itemKey={order => order.code}/>
      : <Blank>{orders.length ? 'Không tìm thấy đơn phù hợp.' : 'Đơn hàng từ cửa hàng sẽ xuất hiện tại đây.'}</Blank>}
    <div className={listFooter}>{shown.length} / {orders.length} đơn hàng</div>
  </section>
}

export function OrderDetails({ code, onClose, onUpdate }) {
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const path = '/orders/' + code

  useEffect(() => {
    const controller = new AbortController()
    adminRequest(path, { signal: controller.signal }).then(setOrder).catch(failure => {
      if (!controller.signal.aborted) setError(failure.message)
    })
    return () => controller.abort()
  }, [path])

  async function update(event) {
    event.preventDefault()
    if (!status || busy) return
    setBusy(true)
    setError('')
    try {
      const updated = await adminRequest(path + '/status', { method: 'PATCH', data: { status, version: order.version } })
      setOrder(updated)
      setStatus('')
      onUpdate(updated)
    } catch (failure) {
      setError(failure.message)
      if (failure.status === 409) {
        try {
          const current = await adminRequest(path)
          setOrder(current)
          setStatus('')
          onUpdate(current)
        } catch { /* Retain the original status error. */ }
      }
    } finally { setBusy(false) }
  }

  const options = order ? orderTransitions[order.status] : []
  const amountRow = 'flex items-baseline justify-between gap-2 py-2 text-sm tabular-nums [&>span:first-child]:min-w-0 [&>span:first-child]:wrap-anywhere [&>span:last-child]:shrink-0'
  return <Dialog title={'Đơn ' + code} onClose={() => !busy && onClose()}>
    {order ? <div className={dialogBody}>
      <p className="text-sm text-muted">{shortDate(new Date(order.createdAt))} · Thanh toán khi nhận hàng</p>
      <p><OrderStatus status={order.status}/></p>
      <section className="space-y-1 text-sm wrap-anywhere">
        <h3 className="font-bold">Thông tin giao hàng</h3><p>{order.name} · {order.phone}</p><p className="text-muted">{order.address}</p>
        {order.note && <p className="text-muted">Ghi chú · {order.note}</p>}
      </section>
      <section>
        <h3 className="font-bold">Sản phẩm</h3>
        <div className="divide-y divide-line">
          {order.items.map(item => <div className={amountRow} key={item.productId}><span>{item.name} × {item.quantity}</span><span>{money(item.price * item.quantity)}</span></div>)}
          <div className={amountRow}><span>Tạm tính</span><span>{money(order.subtotal)}</span></div>
          {order.promoCode && <div className={amountRow + ' text-brand'}><span>Ưu đãi {order.promoCode}</span><span>−{money(order.discount)}</span></div>}
          <div className={amountRow}><span>Phí vận chuyển</span><span>{money(order.shipping)}</span></div>
          <div className={amountRow + ' text-base'}><strong>Tổng cộng</strong><strong className="shrink-0 text-rose">{money(order.total)}</strong></div>
        </div>
      </section>
      <section>
        <h3 className="font-bold">Lịch sử đơn hàng</h3>
        <ol className="divide-y divide-line">{order.history.map((event, index) => <li className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm" key={event.createdAt + index}>
          <OrderStatus status={event.status}/><time className="text-xs text-muted" dateTime={event.createdAt}>{shortDate(new Date(event.createdAt))}</time>
        </li>)}</ol>
      </section>
      {options.length > 0 && <form className="grid gap-2 rounded-xl border border-line p-3" onSubmit={update}>
        <label className={fieldLabel}>Cập nhật trạng thái<select className={field} value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">Chọn trạng thái</option>
          {options.map(option => <option key={option} value={option}>{orderStatuses[option]}</option>)}
        </select></label>
        {status === 'cancelled' && <p className="text-sm text-muted">Số lượng trong đơn sẽ được hoàn về kho.</p>}
        <button className={primaryButton + ' sm:justify-self-start'} disabled={busy || !status}>{busy ? 'Đang cập nhật…' : 'Lưu trạng thái'}</button>
      </form>}
      {error && <p className={formError} role="alert">{error}</p>}
    </div> : <Blank>{error ? <p role="alert">{error}</p> : 'Đang tải đơn hàng…'}</Blank>}
  </Dialog>
}
