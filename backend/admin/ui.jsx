import { useEffect, useRef } from 'react'
import { Leaf, Package, Search, X } from 'lucide-react'
import { field, iconButton } from '../../shared/ui-styles.js'

export const surface = 'min-w-0 rounded-xl border border-line bg-white shadow-sm'
export const toolbar = 'flex min-w-0 flex-wrap items-center gap-2 border-b border-line p-3 sm:p-4'
export const filterField = field + ' sm:w-auto sm:max-w-60'
export const listFooter = 'border-t border-line px-4 py-3 text-sm text-muted'
export const dialogBody = 'min-w-0 space-y-4 p-4 sm:p-5'
export const editorGrid = 'grid min-w-0 gap-3 sm:grid-cols-2'
export const dialogActions = 'sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-line bg-white p-3 sm:px-5'
export const stockWarning = 'font-semibold text-rose'

export function ListSearch({ label, placeholder, value, onChange }) {
  return <label className="flex min-w-0 basis-full items-center gap-2 rounded-lg border border-line px-3 text-muted focus-within:border-brand sm:max-w-sm sm:basis-64 sm:grow">
    <Search size={17} className="shrink-0"/>
    <input className="min-h-11 min-w-0 flex-1 text-base text-ink focus-visible:outline-none sm:text-sm" aria-label={label} placeholder={placeholder} value={value} onChange={onChange}/>
  </label>
}

export function Logo() {
  return <div className="inline-flex items-center gap-2.5 text-white">
    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint text-brand"><Leaf size={22}/></span>
    <div><strong className="block text-xl leading-none tracking-[-.06em]">lá<span className="text-emerald-200">.</span>beauty</strong><small className="mt-1 block text-xs text-white/80">Quản trị cửa hàng</small></div>
  </div>
}

export function ProductThumb({ product }) {
  return <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-mint text-muted">{product.image ? <img className="size-full object-contain" src={product.image} alt="" loading="lazy"/> : <Package size={19}/>}</span>
}
export function StatusPill({ tone = 'muted', children }) {
  const tones = {
    active: 'bg-mint text-brand',
    muted: 'bg-slate-100 text-slate-700',
    shipping: 'bg-blue-50 text-blue-800',
    cancelled: 'bg-rose-soft text-rose',
  }
  return <span className={'inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-1 text-xs leading-tight font-semibold ' + tones[tone]}><i className="size-1.5 shrink-0 rounded-full bg-current"/>{children}</span>
}
export function Status({ active }) {
  return <StatusPill tone={active ? 'active' : 'muted'}>{active ? 'Đang bán' : 'Bản nháp'}</StatusPill>
}
export function Blank({ children }) { return <div className="grid justify-items-center gap-3 p-6 text-center text-sm text-muted">{children}</div> }

export function ResponsiveTable({ label, columns, items, itemKey }) {
  return <div className="@container min-w-0">
    <table className="block w-full text-left text-sm @min-[54rem]:table @min-[54rem]:border-collapse" role="table" aria-label={label}>
      <thead className="sr-only @min-[54rem]:not-sr-only @min-[54rem]:table-header-group @min-[54rem]:bg-mint" role="rowgroup"><tr role="row">{columns.map(column =>
        <th key={column.label} className="px-3 py-2.5 text-xs font-bold text-brand" scope="col" role="columnheader">{column.label}</th>,
      )}</tr></thead>
      <tbody className="grid gap-2 bg-canvas p-2.5 @min-[54rem]:table-row-group @min-[54rem]:bg-white @min-[54rem]:p-0" role="rowgroup">{items.map(item => <tr className="grid grid-cols-2 gap-2.5 rounded-lg border border-line bg-white p-3 @min-[54rem]:table-row @min-[54rem]:border-0 @min-[54rem]:border-b @min-[54rem]:border-line @min-[54rem]:hover:bg-canvas" role="row" key={itemKey(item)}>
        {columns.map((column, index) => <td key={column.label} role="cell" className={'block min-w-0 wrap-anywhere @min-[54rem]:table-cell @min-[54rem]:px-3 @min-[54rem]:py-2.5 ' + (!index || column.action ? 'col-span-full ' : '') + (column.className ?? '')}>
          {index > 0 && !column.action && <span className="mb-1 block text-xs font-medium text-muted @min-[54rem]:hidden" aria-hidden="true">{column.label}</span>}
          {column.render(item)}
        </td>)}
      </tr>)}</tbody>
    </table>
  </div>
}

export function Dialog({ title, onClose, children, wide = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const node = ref.current
    node.showModal()
    return () => node.close()
  }, [])
  return <dialog ref={ref} className={'fixed inset-0 m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] overflow-auto overscroll-contain rounded-2xl bg-white text-ink shadow-2xl backdrop:bg-ink/55 sm:max-h-[90dvh] ' + (wide ? 'max-w-2xl' : 'max-w-lg')} aria-label={title}
    onCancel={event => { event.preventDefault(); onClose() }} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div className="min-w-0">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-line bg-white px-4 py-2">
        <h2 className="min-w-0 text-lg font-bold wrap-anywhere">{title}</h2><button className={iconButton} onClick={onClose} aria-label="Đóng"><X size={22}/></button>
      </header>
      {children}
    </div>
  </dialog>
}
