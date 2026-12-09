import { Tag } from 'lucide-react'
import { money } from '../../shared/commerce.js'
import { field, fieldLabel, formError, secondaryButton, textLink } from '../../shared/ui-styles.js'

export function PromotionField({ code, onCode, applied, needsRefresh, pending, valid, onApply, onRemove, error }) {
  return <section className="grid gap-2 rounded-xl border border-line bg-mint p-3 text-brand" aria-label="Ưu đãi giỏ hàng">
    {applied ? <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm" role="status">
      <Tag size={18}/><span className="flex-1 wrap-anywhere"><strong>{applied.promoCode}</strong><small className="block text-muted">Giảm {money(applied.discount)}</small></span>
      <button type="button" className={textLink} onClick={onRemove} disabled={pending}>Bỏ mã</button>
    </div> : <>
      <form className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-end gap-2" onSubmit={onApply}>
        <label className={fieldLabel}><span className="flex items-center gap-1.5"><Tag size={16}/> Mã ưu đãi</span><input className={field} value={code} onChange={event => onCode(event.target.value)} maxLength={20} autoComplete="off" autoCapitalize="characters" placeholder="Nhập mã" required/></label>
        <button className={secondaryButton + ' border border-brand/35'} disabled={!valid || pending || !code.trim()}>{pending ? 'Đang kiểm tra…' : 'Áp dụng'}</button>
      </form>
      {needsRefresh && <div className="flex flex-wrap items-center justify-between gap-1 text-sm">
        <p>Vui lòng áp dụng lại mã để cập nhật tổng tiền.</p>
        <button type="button" className={textLink} onClick={onRemove} disabled={pending}>Bỏ mã</button>
      </div>}
    </>}
    {error && <p className={formError} role="alert">{error}</p>}
  </section>
}
