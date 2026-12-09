import { useEffect, useState } from 'react'
import { Plus, RefreshCw, Tag } from 'lucide-react'
import { money } from '../../shared/commerce.js'
import { field, fieldLabel, formError, primaryButton, secondaryButton } from '../../shared/ui-styles.js'
import { adminRequest } from './api'
import { Blank, Dialog, dialogActions, dialogBody, editorGrid, ResponsiveTable, StatusPill, surface, toolbar } from './ui'

const statuses = { active: 'Có thể sử dụng', disabled: 'Đã tắt', expired: 'Hết hạn', used: 'Hết lượt' }

function PromotionEditor({ promotion, onClose, onSave }) {
  const [type, setType] = useState(promotion?.type ?? 'percent')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save(event) {
    event.preventDefault()
    if (busy) return
    const fields = new FormData(event.currentTarget)
    const settings = {
      type, amount: Number(fields.get('amount')), minSubtotal: Number(fields.get('minSubtotal')),
      expiresOn: fields.get('expiresOn') || null,
      usageLimit: fields.get('usageLimit') ? Number(fields.get('usageLimit')) : null,
      active: fields.has('active'),
    }
    setBusy(true)
    setError('')
    try {
      const saved = await adminRequest(promotion ? '/promotions/' + promotion.code : '/promotions', {
        method: promotion ? 'PUT' : 'POST',
        data: promotion ? { ...settings, version: promotion.version } : { ...settings, code: fields.get('code') },
      })
      onSave(saved)
    } catch (failure) { setError(failure.message) }
    finally { setBusy(false) }
  }

  return <Dialog title={promotion ? 'Sửa mã ' + promotion.code : 'Tạo mã ưu đãi'} onClose={() => !busy && onClose()}>
    <form onSubmit={save}>
      <div className={dialogBody}>
        <div className={editorGrid}>
          {!promotion && <label className={fieldLabel + ' col-span-full'}>Mã ưu đãi<input className={field} name="code" minLength={3} maxLength={20} placeholder="Ví dụ LA10" autoCapitalize="characters" required/></label>}
          <label className={fieldLabel}>Loại giảm<select className={field} value={type} onChange={event => setType(event.target.value)}>
            <option value="percent">Phần trăm</option><option value="fixed">Số tiền</option>
          </select></label>
          <label className={fieldLabel}>{type === 'percent' ? 'Mức giảm (%)' : 'Mức giảm (₫)'}
            <input className={field} name="amount" type="number" min="1" max={type === 'percent' ? 100 : 50000000} defaultValue={promotion?.amount} required/>
          </label>
          <label className={fieldLabel}>Tiền hàng tối thiểu (₫)<input className={field} name="minSubtotal" type="number" min="0" max="50000000" defaultValue={promotion?.minSubtotal ?? 0} required/></label>
          <label className={fieldLabel}>Giới hạn lượt dùng<input className={field} name="usageLimit" type="number" min="1" max="1000000" placeholder="Không giới hạn" defaultValue={promotion?.usageLimit ?? ''}/></label>
          <label className={fieldLabel + ' col-span-full'}>Dùng đến hết ngày<input className={field} name="expiresOn" type="date" defaultValue={promotion?.expiresOn ?? ''}/><small className="text-xs font-normal text-muted">Bỏ trống để mã không hết hạn. Ngày tính theo giờ Việt Nam.</small></label>
          <label className="col-span-full flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold"><input className="size-4 shrink-0 accent-brand" name="active" type="checkbox" defaultChecked={promotion?.active ?? true}/> Bật mã ưu đãi</label>
        </div>
        {error && <p className={formError} role="alert">{error}</p>}
      </div>
      <div className={dialogActions}>
        <button type="button" className={secondaryButton} onClick={onClose} disabled={busy}>Hủy</button>
        <button className={primaryButton} disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu mã ưu đãi'}</button>
      </div>
    </form>
  </Dialog>
}

export function Promotions() {
  const [items, setItems] = useState(null)
  const [editor, setEditor] = useState(null)
  const [load, setLoad] = useState(0)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    setError('')
    adminRequest('/promotions', { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setItems(result.promotions)
    }).catch(failure => {
      if (!controller.signal.aborted) setError(failure.message)
    })
    return () => controller.abort()
  }, [load])

  function saved(item) {
    setEditor(null)
    setNotice(`Đã lưu mã ${item.code}.`)
    setLoad(value => value + 1)
  }

  const columns = [
    { label: 'Mã', render: item => <strong className="inline-flex items-center gap-2 wrap-anywhere"><Tag size={15} className="shrink-0"/>{item.code}</strong> },
    { label: 'Mức giảm', render: item => item.type === 'percent' ? item.amount + '%' : money(item.amount) },
    { label: 'Tiền hàng tối thiểu', render: item => money(item.minSubtotal) },
    { label: 'Lượt sử dụng', render: item => item.usageLimit ? `${item.usageCount} / ${item.usageLimit}` : item.usageCount },
    { label: 'Hạn dùng', render: item => item.expiresOn ? item.expiresOn.split('-').reverse().join('/') : 'Không giới hạn' },
    { label: 'Trạng thái', render: item => <StatusPill tone={item.status === 'active' ? 'active' : 'muted'}>{statuses[item.status]}</StatusPill> },
    { label: 'Thao tác', action: true, render: item => <button className={secondaryButton} onClick={() => { setEditor({ item }); setNotice('') }}>Sửa mã</button> },
  ]

  return <section className={surface}>
    <div className={toolbar}>
      <button className={primaryButton} onClick={() => { setEditor({}); setNotice('') }}><Plus size={17}/>Tạo mã ưu đãi</button>
      <button className={secondaryButton} onClick={() => setLoad(value => value + 1)}><RefreshCw size={15}/>Tải lại</button>
    </div>
    {notice && <p className="m-3 rounded-lg bg-mint px-3 py-2 text-sm text-brand" role="status">{notice}</p>}
    {error && <p className={formError + ' m-3'} role="alert">{error}</p>}
    {items?.length ? <ResponsiveTable label="Mã ưu đãi" columns={columns} items={items} itemKey={item => item.code}/>
      : <Blank>{items ? 'Chưa có mã ưu đãi.' : error ? 'Chưa tải được danh sách.' : 'Đang tải mã ưu đãi…'}</Blank>}
    {editor && <PromotionEditor promotion={editor.item} onClose={() => setEditor(null)} onSave={saved}/>}
  </section>
}
