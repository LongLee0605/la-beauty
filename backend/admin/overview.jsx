import { ArrowRight, BadgeDollarSign, Boxes, ChevronRight, Package, ShoppingBag, TriangleAlert } from 'lucide-react'
import { money } from '../../shared/commerce.js'
import { textLink } from '../../shared/ui-styles.js'
import { Blank, ProductThumb, Status, stockWarning, surface } from './ui'

export function Overview({ products, orders, go, onEdit }) {
  const active = products.filter(product => product.active)
  const low = active.filter(product => product.stock <= 5).sort((a, b) => a.stock - b.stock)
  const completedValue = orders.reduce((sum, order) => sum + (order.status === 'completed' ? order.total : 0), 0)
  const cards = [
    { label: 'Sản phẩm đang bán', count: active.length, icon: Package, tint: 'bg-mint text-brand', hint: products.length + ' sản phẩm trong danh mục' },
    { label: 'Đơn đã tạo', count: orders.length, icon: ShoppingBag, tint: 'bg-blue-50 text-blue-800', hint: 'Đơn hàng COD' },
    { label: 'Giá trị đã giao', count: money(completedValue), icon: BadgeDollarSign, tint: 'bg-violet-50 text-violet-800', hint: 'Tổng tiền trên các đơn hoàn tất' },
    { label: 'Tồn kho thấp', count: low.length, icon: TriangleAlert, tint: 'bg-amber-50 text-amber-800', hint: 'Sản phẩm còn tối đa 5' },
  ]
  const sectionHead = 'flex flex-wrap items-start justify-between gap-2 border-b border-line p-4'
  const productRow = 'flex min-h-14 w-full min-w-0 cursor-pointer items-center gap-2 px-3 py-2 text-left hover:bg-mint sm:px-4'
  return <>
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">{cards.map(({ label, count, icon: Icon, tint, hint }) => <div className={surface + ' grid content-start gap-1.5 p-3 sm:p-4'} key={label}>
      <span className={'grid size-9 place-items-center rounded-lg ' + tint}><Icon size={19}/></span>
      <p className="text-xs font-medium text-muted sm:text-sm">{label}</p>
      <strong className="text-lg leading-snug wrap-anywhere tabular-nums sm:text-2xl">{count}</strong>
      <small className="text-xs text-muted">{hint}</small>
    </div>)}</div>
    <div className="mt-4 grid gap-3 xl:grid-cols-2">
      <section className={surface}><div className={sectionHead}><div><h2 className="font-bold">Danh mục gần đây</h2><p className="text-sm text-muted">Sản phẩm được thêm gần nhất.</p></div><button className={textLink} onClick={() => go('products')}>Xem tất cả <ArrowRight size={15}/></button></div>
        <div className="divide-y divide-line">{products.slice(0, 5).map(product => <button className={productRow} key={product.id} onClick={() => onEdit(product)}>
          <ProductThumb product={product}/><div className="min-w-0 flex-1 wrap-anywhere"><strong className="block text-sm">{product.name}</strong><small className="block text-xs text-muted">{product.sku} · {product.brand}</small></div><Status active={product.active}/><ChevronRight className="hidden shrink-0 sm:block" size={16}/>
        </button>)}</div>
      </section>
      <section className={surface}><div className={sectionHead}><div><h2 className="font-bold">Cần bổ sung tồn kho</h2><p className="text-sm text-muted">Sản phẩm đang bán còn tối đa 5.</p></div><span className="grid size-9 place-items-center rounded-lg bg-amber-50 text-amber-800"><Boxes size={19}/></span></div>
        {low.length ? <div className="divide-y divide-line">{low.slice(0, 5).map(product => <button className={productRow} key={product.id} onClick={() => onEdit(product)}><ProductThumb product={product}/><div className="min-w-0 flex-1 wrap-anywhere"><strong className="block text-sm">{product.name}</strong><small className="block text-xs text-muted">{product.sku}</small></div><span className={stockWarning + ' shrink-0 text-xs'}>{product.stock ? 'Còn ' + product.stock : 'Hết hàng'}</span></button>)}</div>
          : <Blank>Tồn kho hiện đủ cho các sản phẩm đang bán.</Blank>}
      </section>
    </div>
  </>
}
