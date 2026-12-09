import { useEffect, useRef } from 'react'
import { ArrowLeft, CircleCheck, ImageOff, Leaf, Minus, PackageCheck, Plus, X } from 'lucide-react'
import { iconButton } from '../../shared/ui-styles.js'

export const storeContainer = 'mx-auto w-full max-w-[85rem] px-3 sm:px-6 lg:px-8'
export const sectionTitle = 'text-xl font-bold tracking-tight text-ink sm:text-2xl'
export const panelScroll = 'min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5'

export function Logo({ onClick, light = false }) {
  return <a href="/" className={'inline-flex min-h-11 w-fit shrink-0 items-center gap-1.5 rounded-lg text-[1.3rem] leading-none font-bold tracking-[-.08em] sm:gap-2 sm:text-2xl ' + (light ? 'text-white' : 'text-brand')} onClick={onClick} aria-label="Lá Beauty - trang chủ">
    <span className={'grid size-7 shrink-0 place-items-center rounded-lg sm:size-9 ' + (light ? 'bg-mint text-brand' : 'bg-brand text-mint')}><Leaf className="size-[18px] sm:size-[22px]" strokeWidth={1.8}/></span>
    <span>lá<span className={light ? 'text-emerald-200' : 'text-brand-hover'}>.</span>beauty</span>
  </a>
}

export function ProductImage({ product, className = 'size-full object-cover', ...props }) {
  return product.image
    ? <img src={product.image} alt={product.name} className={className} {...props}/>
    : <span className="grid size-full min-h-8 place-items-center bg-mint text-muted" role="img" aria-label="Sản phẩm chưa có ảnh"><ImageOff size={23} strokeWidth={1.5}/></span>
}

export function Overlay({ title, children, onClose, drawer = false, wide = false, icon: Icon, onBack, notice }) {
  const ref = useRef(null)
  useEffect(() => {
    const node = ref.current
    node.showModal()
    return () => node.close()
  }, [])
  const placement = drawer
    ? 'inset-y-0 right-0 ml-auto h-dvh max-h-dvh w-full overflow-hidden sm:max-w-lg sm:rounded-l-2xl'
    : 'inset-0 m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] overflow-auto overscroll-contain rounded-2xl sm:max-h-[90dvh] ' + (wide ? 'max-w-4xl' : 'max-w-2xl')
  return <dialog ref={ref} className={'fixed bg-white text-ink shadow-2xl backdrop:bg-ink/55 ' + placement}
    aria-label={title} onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div className={'flex min-w-0 flex-col ' + (drawer ? 'h-full' : '')}>
      <header className="sticky top-0 z-10 flex min-h-16 shrink-0 items-center gap-2 border-b border-line bg-white px-3 py-2 sm:px-4">
        {onBack && <button className={iconButton} onClick={onBack} aria-label="Quay lại"><ArrowLeft size={19}/></button>}
        {Icon && <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-mint text-brand"><Icon size={19}/></span>}
        <h2 className="min-w-0 flex-1 text-base font-bold wrap-anywhere sm:text-lg">{title}</h2>
        <button className={iconButton} onClick={onClose} aria-label="Đóng"><X size={22}/></button>
      </header>
      {children}
      {notice && <div className="mx-3 mb-3 flex shrink-0 items-center gap-2 rounded-lg bg-mint px-3 py-2 text-sm font-semibold text-brand" role="status"><CircleCheck size={16} className="shrink-0"/>{notice}</div>}
    </div>
  </dialog>
}

export function Empty({ icon: Icon = PackageCheck, title, text, children }) {
  return <div className="grid justify-items-center gap-3 px-4 py-10 text-center text-sm text-muted sm:py-14">
    <span className="grid size-14 place-items-center rounded-2xl bg-mint text-brand"><Icon size={26}/></span>
    <h3 className="text-lg font-bold text-ink">{title}</h3>
    {text && <p className="max-w-sm">{text}</p>}{children}
  </div>
}

export function Quantity({ quantity, max, onChange }) {
  return <div className="inline-flex w-fit items-center rounded-lg border border-line bg-white text-sm font-semibold tabular-nums">
    <button type="button" className={iconButton} disabled={quantity <= 1} onClick={() => onChange(quantity - 1)} aria-label="Giảm số lượng"><Minus size={14}/></button>
    <span className="min-w-5 text-center">{quantity}</span>
    <button type="button" className={iconButton} disabled={quantity >= max} onClick={() => onChange(quantity + 1)} aria-label="Tăng số lượng"><Plus size={14}/></button>
  </div>
}
