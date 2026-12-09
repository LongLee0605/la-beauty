import { useEffect, useState } from 'react'
import { CircleCheck, Eye, EyeOff, ImagePlus, Package, Pencil } from 'lucide-react'
import { money, normalize } from '../../shared/commerce.js'
import { field, fieldLabel, formError, primaryButton, secondaryButton, textLink } from '../../shared/ui-styles.js'
import { adminRequest } from './api'
import { Blank, Dialog, dialogActions, dialogBody, editorGrid, filterField, ListSearch, listFooter, ProductThumb, ResponsiveTable, Status, stockWarning, surface, toolbar } from './ui'

export function ProductList({ products, categories, onEdit, onInventory, onStatus, pendingStatus, statusError }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [status, setStatus] = useState('')
  const [stock, setStock] = useState('')
  const term = normalize(query.trim())
  const shown = products.filter(product =>
    (!filter || product.category === filter) &&
    (!status || product.active === (status === 'active')) &&
    (!stock || (stock === 'empty' ? product.stock === 0 : product.stock > 0 && product.stock <= 5)) &&
    normalize(product.name + ' ' + product.sku + ' ' + product.brand).includes(term)
  )
  const categoryNames = new Map(categories.map(category => [category.id, category.name]))
  const columns = [
    { label: 'Sản phẩm', render: product => <div className="flex min-w-0 items-center gap-2"><ProductThumb product={product}/><span className="min-w-0"><strong className="block">{product.name}</strong><small className="block text-xs text-muted">{product.sku} · {product.brand}</small></span></div> },
    { label: 'Danh mục', render: product => categoryNames.get(product.category) },
    { label: 'Giá bán', className: 'font-semibold tabular-nums', render: product => money(product.price) },
    { label: 'Tồn kho', render: product => <button className={secondaryButton} aria-label={'Kho hàng ' + product.name} onClick={() => onInventory(product.id)}><Package size={15}/><span className={product.stock <= 5 ? stockWarning : 'tabular-nums'}>{product.stock}</span></button> },
    { label: 'Trạng thái', render: product => <Status active={product.active}/> },
    { label: 'Thao tác', action: true, render: product => <div className="flex flex-wrap gap-1.5">
      <button className={secondaryButton} aria-label={'Sửa ' + product.name} onClick={() => onEdit(product)}><Pencil size={16}/>Sửa</button>
      <button className={secondaryButton} aria-label={(product.active ? 'Ẩn ' : 'Đăng bán ') + product.name}
        disabled={pendingStatus.includes(product.id)} onClick={() => onStatus(product)}>
        {product.active ? <EyeOff size={17}/> : <Eye size={17}/>} {product.active ? 'Ẩn' : 'Đăng bán'}
      </button>
    </div> },
  ]
  return <section className={surface}>
    <div className={toolbar}>
      <ListSearch label="Tìm trong sản phẩm" placeholder="Tìm tên, SKU, thương hiệu…" value={query} onChange={event => setQuery(event.target.value)}/>
      <select className={filterField} aria-label="Lọc danh mục" value={filter} onChange={event => setFilter(event.target.value)}><option value="">Tất cả danh mục</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
      <select className={filterField} aria-label="Lọc trạng thái" value={status} onChange={event => setStatus(event.target.value)}><option value="">Tất cả trạng thái</option><option value="active">Đang bán</option><option value="draft">Bản nháp</option></select>
      <select className={filterField} aria-label="Lọc tồn kho" value={stock} onChange={event => setStock(event.target.value)}><option value="">Mọi mức tồn kho</option><option value="low">Sắp hết · 1–5</option><option value="empty">Hết hàng</option></select>
    </div>
    {statusError && <p className={formError + ' m-3'} role="alert">{statusError}</p>}
    {shown.length ? <ResponsiveTable label="Sản phẩm" columns={columns} items={shown} itemKey={product => product.id}/>
      : <Blank>Không có sản phẩm phù hợp với bộ lọc.</Blank>}
    <div className={listFooter}>{shown.length} / {products.length} sản phẩm</div>
  </section>
}

export function ProductEditor({ product, categories, onClose, onSave }) {
  const [image, setImage] = useState(product?.image || '')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!file) { setPreview(''); return }
    const src = URL.createObjectURL(file)
    setPreview(src)
    return () => URL.revokeObjectURL(src)
  }, [file])
  async function save(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const values = Object.fromEntries(new FormData(event.currentTarget))
    delete values.file
    try {
      let uploaded = image
      if (file) {
        const form = new FormData()
        form.append('image', file)
        uploaded = (await adminRequest('/media', { method: 'POST', data: form })).image
        setImage(uploaded)
        setFile(null)
      }
      const saved = await adminRequest(product ? '/products/' + product.id : '/products', {
        method: product ? 'PUT' : 'POST',
        data: { ...values, image: uploaded, price: Number(values.price), originalPrice: Number(values.originalPrice),
          stock: Number(values.stock), active: values.status === 'active', featured: values.featured === 'on', version: product?.version },
      })
      onSave(saved)
    } catch (failure) { setError(failure.message) }
    finally { setBusy(false) }
  }
  return <Dialog title={product ? 'Sửa sản phẩm' : 'Thêm sản phẩm'} wide onClose={() => !busy && onClose()}>
    <form onSubmit={save}>
      <div className={dialogBody}>
        <div className="flex min-w-0 flex-wrap items-start gap-3 rounded-xl border border-line bg-mint p-3">
          <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-white text-brand">
            {preview || image ? <img className="size-full object-contain" src={preview || image} alt="Ảnh xem trước"/> : <ImagePlus size={27} strokeWidth={1.5}/>}
          </span>
          <div className="min-w-0 flex-1 basis-44">
            <label className={fieldLabel}>Tải ảnh sản phẩm<input className={field + ' file:mr-2 file:rounded-md file:bg-mint file:px-2 file:py-1 file:text-brand'} type="file" name="file" accept="image/jpeg,image/png,image/webp" onChange={event => setFile(event.target.files?.[0] || null)}/></label>
            <small className="mt-1 block text-xs text-muted">JPG, PNG hoặc WebP · Tối đa 4 MB</small>
            {(image || file) && <button type="button" className={textLink} onClick={() => { setImage(''); setFile(null) }}>Gỡ ảnh</button>}
          </div>
        </div>
        <div className={editorGrid}>
          <label className={fieldLabel + ' col-span-full'}>Tên sản phẩm<input className={field} name="name" required maxLength={140} defaultValue={product?.name} placeholder="Ví dụ Kem dưỡng ẩm dịu nhẹ"/></label>
          <label className={fieldLabel}>Mã SKU<input className={field} name="sku" required maxLength={35} defaultValue={product?.sku} placeholder="LA-013"/></label>
          <label className={fieldLabel}>Thương hiệu<input className={field} name="brand" required maxLength={60} defaultValue={product?.brand} placeholder="Ví dụ Lá Lab"/></label>
          <label className={fieldLabel}>Danh mục<select className={field} name="category" aria-label="Danh mục" defaultValue={product?.category}>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label className={fieldLabel}>Dung tích / Khối lượng<input className={field} name="size" maxLength={35} defaultValue={product?.size} placeholder="Ví dụ 50 ml"/></label>
          <label className={fieldLabel}>Giá bán (₫)<input className={field} name="price" type="number" required min="1" max="50000000" defaultValue={product?.price}/></label>
          <label className={fieldLabel}>Giá gốc (₫)<input className={field} name="originalPrice" type="number" min="0" max="50000000" defaultValue={product?.originalPrice || ''} placeholder="Để trống nếu không giảm giá"/></label>
          <label className={fieldLabel}>Tồn kho<input className={field} name="stock" type="number" required min="0" max="100000" defaultValue={product?.stock ?? 0}/></label>
          <label className={fieldLabel}>Trạng thái<select className={field} name="status" aria-label="Trạng thái" defaultValue={product?.active ? 'active' : 'draft'}><option value="draft">Bản nháp</option><option value="active">Đang bán</option></select></label>
          <label className={fieldLabel + ' col-span-full'}>Từ khóa tư vấn<input className={field} name="tags" maxLength={280} defaultValue={product?.tags} placeholder="Ví dụ da nhạy cảm, cấp ẩm, ceramide"/></label>
          <label className={fieldLabel + ' col-span-full'}>Mô tả<textarea className={field + ' resize-y'} name="description" rows="3" maxLength={2000} defaultValue={product?.description} placeholder="Công dụng, đặc điểm và cách dùng"/></label>
          <label className="col-span-full flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold"><input className="size-4 shrink-0 accent-brand" type="checkbox" name="featured" defaultChecked={product?.featured}/> Hiển thị trong sản phẩm nổi bật</label>
        </div>
        {error && <p className={formError} role="alert">{error}</p>}
      </div>
      <div className={dialogActions}><button type="button" className={secondaryButton} disabled={busy} onClick={onClose}>Hủy</button><button className={primaryButton} disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu sản phẩm'}<CircleCheck size={17}/></button></div>
    </form>
  </Dialog>
}
