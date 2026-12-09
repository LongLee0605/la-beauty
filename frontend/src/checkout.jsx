import { useState } from 'react'
import { ArrowRight, Check, CircleCheck, ShoppingBag, Trash2, Truck } from 'lucide-react'
import { freeShippingMinimum, maxOrderLines, maxOrderQuantity, money, shippingFee } from '../../shared/commerce.js'
import { request } from '../../shared/api.js'
import { field, fieldLabel, formError, iconButton, primaryButton, secondaryButton } from '../../shared/ui-styles.js'
import { Empty, Overlay, panelScroll, ProductImage, Quantity } from './ui'
import { loadAttempt, newAttempt, saveAttempt } from './checkout-attempt'
import { PromotionField } from './promotion-field'

export function Cart({ items, demo, quote, setQuote, onClose, onChange, onReceipt, onTrack, refresh }) {
  const [step, setStep] = useState('cart')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState(null)
  const [attempt, setAttempt] = useState(() => loadAttempt(items))
  const [delivery, setDelivery] = useState({ name: '', phone: '', address: '', note: '' })
  const [promoCode, setPromoCode] = useState(quote?.promoCode ?? '')
  const [promoError, setPromoError] = useState('')
  const [checkingPromo, setCheckingPromo] = useState(false)
  const orderItems = items.map(item => ({ productId: item.id, quantity: item.quantity, expectedPrice: item.price }))
  const cartKey = JSON.stringify(orderItems)
  const applied = quote?.cartKey === cartKey ? quote : null
  const needsRefresh = Boolean(quote?.promoCode && !applied)
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const shipping = shippingFee(subtotal)
  const validStock = items.every(item => Math.min(item.stock, maxOrderQuantity) >= item.quantity)
  const valid = items.length > 0 && items.length <= maxOrderLines && validStock
  const busy = pending || checkingPromo
  const canOrder = !busy && valid && !needsRefresh

  function remember(value) {
    saveAttempt(value)
    setAttempt(value)
  }

  function showReceipt(result) {
    remember(null)
    setReceipt(result)
    setStep('receipt')
    onReceipt(result)
  }

  async function checkout(event) {
    event.preventDefault()
    if (!canOrder) return
    setPending(true)
    setError('')
    const current = attempt ?? newAttempt()
    remember(current)
    try {
      const result = await request('/orders', {
        method: 'POST',
        data: { ...delivery, ...current, items: orderItems, promoCode: applied?.promoCode, expectedDiscount: applied?.discount },
      })
      showReceipt(result)
    } catch (failure) {
      if (!attempt && [400, 409, 429].includes(failure.status) && failure.code !== 'ORDER_REQUEST_CONFLICT') remember(null)
      if (failure.code === 'PROMOTION_CHANGED' || failure.code === 'PROMOTION_UNAVAILABLE') {
        setQuote(currentQuote => ({ ...currentQuote, cartKey: null }))
      }
      setError(failure.message)
      if (failure.status === 409 && failure.code !== 'ORDER_REQUEST_CONFLICT') refresh()
    } finally {
      setPending(false)
    }
  }

  async function applyPromotion(event) {
    event.preventDefault()
    if (busy || !valid || !promoCode.trim()) return
    setCheckingPromo(true)
    setPromoError('')
    setError('')
    try {
      const data = await request('/orders/quote', { method: 'POST', data: { items: orderItems, promoCode } })
      setQuote({ ...data, cartKey })
      setPromoCode(data.promoCode)
    } catch (failure) {
      setPromoError(failure.message)
      if (failure.status === 409 && failure.code !== 'PROMOTION_UNAVAILABLE') refresh()
    } finally { setCheckingPromo(false) }
  }

  function removePromotion() {
    setQuote(null)
    setPromoCode('')
    setPromoError('')
    setError('')
  }

  async function recover() {
    if (busy || !attempt) return
    setPending(true)
    setError('')
    try {
      showReceipt(await request('/orders/recover', { method: 'POST', data: attempt }))
    } catch (failure) {
      if (failure.status === 404) {
        remember(null)
        setError('Yêu cầu trước chưa có đơn. Bạn có thể đặt hàng lại.')
      } else setError(failure.message)
    } finally { setPending(false) }
  }

  function updateDelivery(event) {
    const { name, value } = event.target
    setDelivery(current => ({ ...current, [name]: value }))
  }

  const recovery = attempt && <button className={secondaryButton} disabled={busy} type="button" onClick={recover}>Kiểm tra đơn trước</button>
  const title = step === 'cart' ? 'Giỏ hàng' : step === 'checkout' ? 'Đặt hàng' : 'Thông tin đơn hàng'
  return <Overlay title={title} icon={ShoppingBag} drawer onClose={() => !busy && onClose()} onBack={step === 'checkout' ? () => { if (!busy) setStep('cart') } : undefined}>
    {step === 'receipt' ? <div className={panelScroll}>
      <Empty icon={CircleCheck} title="Đặt hàng thành công!" text={'Mã đơn ' + receipt.code}>
        <p>Tổng đơn hàng <strong>{money(receipt.total)}</strong></p>
        {receipt.promoCode && <p>Mã {receipt.promoCode} · Giảm {money(receipt.discount)}</p>}
        <button className={primaryButton} onClick={() => onTrack(receipt.code)}>Tra cứu đơn hàng<ArrowRight size={16}/></button>
      </Empty>
    </div> : !items.length ? <div className={panelScroll}>
      <Empty icon={ShoppingBag} title="Giỏ hàng đang trống" text="Thêm sản phẩm để bắt đầu mua sắm.">
        {recovery || <button className={primaryButton} onClick={onClose}>Xem sản phẩm<ArrowRight size={16}/></button>}
        {error && <p className={formError} role="alert">{error}</p>}
      </Empty>
    </div> : <div className="flex min-h-0 flex-1 flex-col">
      <div className={panelScroll + ' space-y-3'}>
        <PromotionField code={promoCode} onCode={value => { setPromoCode(value); setPromoError('') }} applied={applied}
          needsRefresh={needsRefresh} pending={busy} valid={valid} onApply={applyPromotion} onRemove={removePromotion} error={promoError}/>
        {step === 'cart' ? <>
          <p className="flex items-center gap-2 rounded-lg bg-mint px-3 py-2.5 text-sm text-brand"><Truck size={17} className="shrink-0"/>{shipping === 0 ? 'Đơn của bạn được miễn phí vận chuyển.' : 'Mua thêm ' + money(freeShippingMinimum - subtotal) + ' để được miễn phí vận chuyển.'}</p>
          {items.map(item => <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 border-b border-line pb-3" key={item.id}>
            <div className="size-12 overflow-hidden rounded-lg bg-mint sm:size-16"><ProductImage product={item} className="size-full object-contain"/></div>
            <div className="grid min-w-0 justify-items-start gap-1.5 text-sm wrap-anywhere"><strong>{item.name}</strong><span className="font-semibold text-rose">{money(item.price)}</span>
              <Quantity quantity={item.quantity} max={Math.min(item.stock, maxOrderQuantity)} onChange={quantity => onChange(item.id, quantity)}/>
              {item.stock < item.quantity && <span className="text-xs font-semibold text-rose">Tồn kho hiện còn {item.stock}</span>}
            </div>
            <button className={iconButton + ' text-rose enabled:hover:bg-rose-soft'} aria-label={'Xóa ' + item.name} onClick={() => onChange(item.id, 0)}><Trash2 size={17}/></button>
          </div>)}
        </> : <form id="checkout-form" className="grid min-w-0 gap-3" onSubmit={checkout}>
          <h3 className="font-bold">Thông tin giao hàng</h3>
          <label className={fieldLabel}>Họ và tên<input className={field} name="name" required autoComplete="name" maxLength={80} value={delivery.name} onChange={updateDelivery}/></label>
          <label className={fieldLabel}>Số điện thoại<input className={field} name="phone" required type="tel" autoComplete="tel" maxLength={20} value={delivery.phone} onChange={updateDelivery}/></label>
          <label className={fieldLabel}>Địa chỉ giao hàng<textarea className={field + ' min-h-18 resize-y'} name="address" required autoComplete="street-address" minLength={8} maxLength={240} placeholder="Số nhà, đường, phường/xã, tỉnh/thành phố" value={delivery.address} onChange={updateDelivery}/></label>
          <label className={fieldLabel}><span>Ghi chú <small className="font-normal text-muted">(tùy chọn)</small></span><textarea className={field + ' min-h-18 resize-y'} name="note" maxLength={280} value={delivery.note} onChange={updateDelivery}/></label>
          <div className="flex items-start gap-2 rounded-lg bg-mint p-3 text-sm text-brand"><span className="mt-0.5 shrink-0"><Check size={16}/></span><div><strong>Thanh toán khi nhận hàng</strong>{demo && <small className="mt-0.5 block">COD mô phỏng cho bản demo.</small>}</div></div>
        </form>}
        {!validStock && <p className={formError} role="alert">Tồn kho đã đổi. Hãy cập nhật số lượng trong giỏ.</p>}
        {items.length > maxOrderLines && <p className={formError} role="alert">Mỗi đơn tối đa {maxOrderLines} mặt hàng khác nhau.</p>}
        {error && <p className={formError} role="alert">{error}</p>}
      </div>
      <div className="grid shrink-0 gap-2 border-t border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-sm tabular-nums [&>div]:flex [&>div]:items-baseline [&>div]:justify-between [&>div]:gap-2">
        <div><span>Tạm tính</span><span>{money(subtotal)}</span></div>
        <div><span>Vận chuyển</span><span>{shipping ? money(shipping) : 'Miễn phí'}</span></div>
        {applied && <div><span>Ưu đãi</span><span className="font-semibold text-brand-hover">−{money(applied.discount)}</span></div>}
        <div className="border-t border-line pt-1.5"><span className="font-semibold">Tổng cộng</span><strong className="text-lg text-rose">{money(applied?.total ?? subtotal + shipping)}</strong></div>
        {recovery}
        {step === 'cart' ? <button className={primaryButton} disabled={!canOrder} onClick={() => setStep('checkout')}>Tiến hành đặt hàng<ArrowRight size={17}/></button>
          : <button className={primaryButton} form="checkout-form" type="submit" disabled={!canOrder}>{pending ? 'Đang tạo đơn…' : 'Xác nhận đặt hàng'}<ArrowRight size={17}/></button>}
      </div>
    </div>}
  </Overlay>
}
