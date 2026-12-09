import { useState } from 'react'
import { ArrowRight, Columns2, Heart, ShoppingBag, Star, X } from 'lucide-react'
import { maxOrderQuantity, money } from '../../shared/commerce.js'
import { iconButton, primaryButton, secondaryButton } from '../../shared/ui-styles.js'
import { productPath } from './product-route'
import { Empty, Overlay, ProductImage, Quantity } from './ui'

function ProductLink({ product, onOpen, children, ...props }) {
  function open(event) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    onOpen(product)
  }
  return <a href={productPath(product.id) + location.search} onClick={open} {...props}>{children}</a>
}

export function ProductCard({ product, liked, compared, onLike, onOpen, onAdd, onCompare }) {
  const discount = product.originalPrice ? Math.round(100 * (1 - product.price / product.originalPrice)) : 0
  return <article className="group flex h-full min-w-0 flex-col rounded-xl border border-line bg-white shadow-sm transition-shadow hover:shadow-md motion-reduce:transition-none">
    <div className="relative aspect-[5/4] overflow-hidden rounded-t-xl bg-mint">
      <ProductLink product={product} onOpen={onOpen} className="block size-full" tabIndex={-1} aria-label={'Xem ' + product.name}><ProductImage product={product} className="size-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105 motion-reduce:transition-none" loading="lazy" decoding="async"/></ProductLink>
      {discount > 0 && <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-rose-soft px-2 py-1 text-[11px] font-bold text-rose">-{discount}%</span>}
      <button className={iconButton + ' absolute top-1.5 right-1.5 rounded-full bg-white/95 shadow-sm aria-pressed:bg-rose-soft aria-pressed:text-rose'} aria-label={(liked ? 'Bỏ yêu thích ' : 'Yêu thích ') + product.name} aria-pressed={liked} onClick={() => onLike(product.id)}><Heart size={17} fill={liked ? 'currentColor' : 'none'}/></button>
    </div>
    <div className="flex min-w-0 flex-1 flex-col gap-1.5 px-2.5 pt-3 pb-1.5 sm:px-3.5">
      <span className="truncate text-[11px] font-bold tracking-wide text-muted uppercase">{product.brand}</span>
      <ProductLink product={product} onOpen={onOpen} className="line-clamp-2 min-h-[2.5em] rounded-sm text-xs leading-snug font-bold wrap-anywhere hover:text-brand-hover sm:text-sm">{product.name}</ProductLink>
      <div className="flex min-h-4 flex-wrap items-center gap-x-2 text-xs text-muted">{product.rating > 0 && <span className="inline-flex items-center gap-1"><Star size={13} className="text-amber-600" fill="currentColor"/>{product.rating.toFixed(1)}</span>}{product.size && <span>{product.size}</span>}</div>
      <div className="mt-auto flex min-w-0 items-center justify-between gap-1">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <strong className="text-[13px] text-rose tabular-nums sm:text-base">{money(product.price)}</strong>
          {product.originalPrice > 0 && <del className="text-[10px] text-muted sm:text-xs">{money(product.originalPrice)}</del>}
        </div>
        <button className={iconButton + ' bg-mint enabled:hover:bg-emerald-100'} disabled={!product.stock} aria-label={'Thêm vào giỏ ' + product.name} onClick={() => onAdd(product)}><ShoppingBag size={18}/></button>
      </div>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-1 border-t border-line">
        <span className={'py-1 text-[11px] font-semibold ' + (product.stock ? 'text-brand-hover' : 'text-rose')}>{product.stock ? 'Còn hàng' : 'Hết hàng'}</span>
        <button className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-md px-1 text-[11px] font-semibold text-brand hover:bg-mint aria-pressed:bg-mint sm:px-2" aria-label={'So sánh ' + product.name} aria-pressed={compared} onClick={() => onCompare(product.id)}><Columns2 size={14}/>{compared ? 'Đã chọn' : 'So sánh'}</button>
      </div>
    </div>
  </article>
}

export function CompareTray({ products, onRemove, onOpen }) {
  return <aside className="fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-30 mx-auto flex w-fit max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-2xl border border-line bg-white p-1.5 text-brand shadow-xl sm:gap-3 sm:p-2" aria-label="Danh sách so sánh">
    <span className="flex shrink-0 items-center gap-1 pl-0.5 text-xs font-bold whitespace-nowrap"><Columns2 className="hidden size-4 sm:block"/> {products.length}/3 <span className="hidden sm:inline">đã chọn</span></span>
    <div className="flex min-w-0 gap-1.5">{products.map(product => <span key={product.id} className="relative block size-9 min-w-8 rounded-md bg-mint sm:size-11">
      <ProductImage product={product} className="size-full rounded-md object-cover"/><button className="absolute -top-1 -right-1 grid size-7 cursor-pointer place-items-center rounded-full border border-line bg-white text-brand hover:bg-mint" onClick={() => onRemove(product.id)} aria-label={'Bỏ so sánh ' + product.name}><X size={13}/></button>
    </span>)}</div>
    <button className={primaryButton + ' shrink-0 whitespace-nowrap'} disabled={products.length < 2} onClick={onOpen}>So sánh <ArrowRight size={15} className="hidden sm:block"/></button>
  </aside>
}

export function CompactProducts({ items, onOpen }) {
  return <ul className="grid min-w-0 auto-cols-[minmax(10rem,42%)] grid-flow-col gap-2 overflow-x-auto overscroll-x-contain p-1 sm:auto-cols-[minmax(11rem,30%)] lg:auto-cols-[minmax(11rem,1fr)]">{items.map(product => <li key={product.id}>
    <ProductLink className="flex h-full min-h-17 min-w-0 items-center gap-2 rounded-lg border border-line bg-white p-2 hover:border-brand/50" product={product} onOpen={onOpen}>
      <span className="size-11 shrink-0 overflow-hidden rounded-md bg-mint"><ProductImage product={product} alt="" loading="lazy" decoding="async"/></span>
      <div className="min-w-0"><strong className="block text-xs leading-snug wrap-anywhere">{product.name}</strong><small className="mt-0.5 block text-xs font-medium text-rose">{money(product.price)}</small></div>
    </ProductLink>
  </li>)}</ul>
}

export function ProductDetails({ product, related, onOpen, onClose, onAdd, liked, onLike, notice }) {
  const [quantity, setQuantity] = useState(1)
  return <Overlay title="Chi tiết sản phẩm" onClose={onClose} notice={notice}>
    <div className="grid min-w-0 gap-4 p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-5 sm:p-5">
      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-mint sm:aspect-square"><ProductImage product={product} className="size-full object-contain"/></div>
      <div className="grid min-w-0 content-start gap-2.5">
        <span className="text-xs font-bold tracking-wide text-muted uppercase">{product.brand}</span>
        <h3 className="text-xl leading-tight font-bold wrap-anywhere sm:text-2xl">{product.name}</h3>
        <div className="flex flex-wrap items-baseline gap-2"><strong className="text-xl text-rose">{money(product.price)}</strong>{product.originalPrice > 0 && <del className="text-sm text-muted">{money(product.originalPrice)}</del>}</div>
        {product.size && <p className="text-sm text-muted">Dung tích / Khối lượng <strong className="text-ink">{product.size}</strong></p>}
        <p className="text-sm leading-relaxed wrap-anywhere text-muted">{product.description || 'Xem các lựa chọn khác trong cùng danh mục.'}</p>
        <p className={'text-sm font-semibold ' + (product.stock ? 'text-brand-hover' : 'text-rose')}>{product.stock ? 'Còn hàng · ' + product.stock + ' sản phẩm' : 'Tạm hết hàng'}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Quantity quantity={quantity} max={Math.min(product.stock, maxOrderQuantity)} onChange={setQuantity}/>
          <button className={primaryButton} disabled={!product.stock} onClick={() => onAdd(product, quantity)}><ShoppingBag size={17}/>Thêm vào giỏ</button>
          <button className={iconButton + ' border border-line aria-pressed:text-rose'} aria-pressed={liked} aria-label={liked ? 'Bỏ yêu thích' : 'Yêu thích sản phẩm'} onClick={() => onLike(product.id)}><Heart size={18} fill={liked ? 'currentColor' : 'none'}/></button>
        </div>
      </div>
    </div>
    {related.length > 0 && <section className="border-t border-line p-4 sm:p-5">
      <h3 className="mb-2 font-bold">Sản phẩm cùng danh mục</h3><CompactProducts items={related} onOpen={onOpen}/>
    </section>}
  </Overlay>
}

export function Comparison({ products, categories, onClose, onOpen, onAdd, notice }) {
  const rows = [
    { label: 'Giá bán', value: product => <strong className="text-rose">{money(product.price)}</strong> },
    { label: 'Danh mục', value: product => categories.find(category => category.id === product.category)?.name || '—' },
    { label: 'Dung tích', value: product => product.size || '—' },
    { label: 'Tồn kho', value: product => product.stock ? 'Còn ' + product.stock : 'Hết hàng' },
    { label: 'Đặc điểm', value: product => product.tags || '—' },
  ]
  return <Overlay title="So sánh sản phẩm" icon={Columns2} onClose={onClose} wide notice={notice}>
    {products.length < 2 ? <Empty icon={Columns2} title="Chọn ít nhất hai sản phẩm" text="Thêm sản phẩm đang bán để xem thông tin cạnh nhau."/>
      : <div className="overflow-x-auto overscroll-x-contain p-3 sm:p-4" tabIndex={0} aria-label="Bảng so sánh có thể cuộn ngang"><table className={'w-full table-fixed text-left text-sm [&_th]:border-b [&_th]:border-line [&_th]:p-2 [&_th]:align-top [&_td]:border-b [&_td]:border-line [&_td]:p-2 [&_td]:align-top [&_td]:wrap-anywhere ' + (products.length > 2 ? 'min-w-[36rem]' : 'min-w-[26rem]')}>
        <thead><tr><th scope="col" className="w-24"><span className="sr-only">Thông tin</span></th>{products.map(product => <th scope="col" key={product.id}>
          <button className="grid w-full cursor-pointer gap-1 rounded-lg text-left hover:text-brand-hover" onClick={() => onOpen(product)}><span className="block h-24 w-full overflow-hidden rounded-lg bg-mint"><ProductImage product={product} className="size-full object-contain"/></span><small className="text-xs text-muted">{product.brand}</small>{product.name}</button>
        </th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.label}><th scope="row">{row.label}</th>{products.map(product => <td key={product.id}>{row.value(product)}</td>)}</tr>)}
          <tr><th scope="row"><span className="sr-only">Đặt mua</span></th>{products.map(product => <td key={product.id}>
            <button className={secondaryButton + ' w-full'} disabled={!product.stock} onClick={() => onAdd(product)} aria-label={'Thêm vào giỏ ' + product.name}><ShoppingBag size={16}/>Thêm vào giỏ</button>
          </td>)}</tr>
        </tbody>
      </table></div>}
  </Overlay>
}
