import { useState } from 'react'
import { Link2, SlidersHorizontal, X } from 'lucide-react'
import { field, secondaryButton, textLink } from '../../shared/ui-styles.js'
import { catalogSorts, priceBands } from './catalog'

export function CatalogFilters({ brands, filters, update, notify }) {
  const [showLink, setShowLink] = useState(false)
  const { priceBand, brand, stockOnly, sort, discountedOnly } = filters
  const chips = [
    { key: 'priceBand', label: priceBands.find(item => item.id === priceBand)?.label, reset: '' },
    { key: 'brand', label: brand, reset: '' },
    { key: 'stockOnly', label: stockOnly && 'Còn hàng', reset: false },
    { key: 'discountedOnly', label: discountedOnly && 'Đang giảm giá', reset: false },
  ].filter(chip => chip.label)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(location.href)
      setShowLink(false)
      notify('Đã sao chép liên kết danh mục.')
    } catch { setShowLink(true) }
  }

  return <>
    <div className="mb-3 grid min-w-0 grid-cols-2 items-center gap-2 rounded-xl border border-line bg-white p-2.5 sm:flex sm:flex-wrap sm:p-3" role="group" aria-label="Bộ lọc sản phẩm">
      <span className="col-span-full flex items-center gap-2 text-sm font-bold text-brand"><SlidersHorizontal size={17}/> Bộ lọc</span>
      <select className={field + ' sm:w-auto sm:max-w-60'} value={priceBand} onChange={event => update({ priceBand: event.target.value })} aria-label="Lọc theo mức giá">
        <option value="">Mọi mức giá</option>{priceBands.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
      <select className={field + ' sm:w-auto sm:max-w-60'} value={brand} onChange={event => update({ brand: event.target.value })} aria-label="Lọc theo thương hiệu">
        <option value="">Tất cả thương hiệu</option>
        {brand && !brands.includes(brand) && <option value={brand}>{brand}</option>}
        {brands.map(item => <option key={item}>{item}</option>)}
      </select>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 px-1 text-xs font-semibold sm:text-sm"><input className="size-4 shrink-0 accent-brand" type="checkbox" checked={stockOnly} onChange={event => update({ stockOnly: event.target.checked })}/> Còn hàng</label>
      {filters.filter !== 'sale' && <label className="flex min-h-11 cursor-pointer items-center gap-2 px-1 text-xs font-semibold sm:text-sm"><input className="size-4 shrink-0 accent-brand" type="checkbox" checked={discountedOnly} onChange={event => update({ discountedOnly: event.target.checked })}/> Đang giảm giá</label>}
      <select className={field + ' col-span-full sm:ml-auto sm:w-auto'} value={sort} onChange={event => update({ sort: event.target.value })} aria-label="Sắp xếp sản phẩm">
        {Object.entries(catalogSorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <button className={secondaryButton + ' col-span-full sm:justify-self-start'} onClick={copyLink}><Link2 size={16}/>Sao chép liên kết</button>
      {showLink && <input className={field + ' col-span-full sm:basis-full'} aria-label="Liên kết danh mục" readOnly value={location.href} onFocus={event => event.target.select()}/>}
    </div>
    {chips.length > 0 && <div className="mb-3 flex flex-wrap items-center gap-2" aria-label="Bộ lọc đang áp dụng">
      {chips.map(chip => <button key={chip.key} className="flex min-h-10 max-w-full cursor-pointer items-center gap-1.5 rounded-full bg-mint px-2.5 text-xs font-semibold wrap-anywhere text-brand hover:bg-emerald-100" aria-label={'Bỏ lọc ' + chip.label} onClick={() => update({ [chip.key]: chip.reset })}>{chip.label}<X size={14} className="shrink-0"/></button>)}
      <button className={textLink} onClick={() => update({ brand: '', priceBand: '', stockOnly: false, discountedOnly: false })}>Xóa bộ lọc</button>
    </div>}
  </>
}
