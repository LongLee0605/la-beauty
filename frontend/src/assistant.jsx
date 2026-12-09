import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Send, ShoppingBag, Sparkles } from 'lucide-react'
import { money } from '../../shared/commerce.js'
import { request } from '../../shared/api.js'
import { field, iconButton, primaryButton, secondaryButton, textLink } from '../../shared/ui-styles.js'
import { Overlay, panelScroll, ProductImage } from './ui'

const suggestions = ['Kem chống nắng cho da dầu dưới 300k', 'Kem dưỡng cho da nhạy cảm', 'Sữa rửa mặt dịu nhẹ dưới 200k']
export function Assistant({ onClose, onOpen, onAdd, messages, setMessages, draft, setDraft, pending, send, notice }) {
  const bottom = useRef(null)
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }) }, [messages, pending])
  return <Overlay title="Trợ lý làm đẹp" icon={Sparkles} onClose={onClose} drawer notice={notice}>
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={panelScroll + ' space-y-3'} role="log" aria-label="Cuộc tư vấn">
        <div className="grid justify-items-center gap-2 rounded-xl bg-mint p-4 text-center">
          <span className="grid size-11 place-items-center rounded-lg bg-white text-brand"><Sparkles size={23}/></span>
          <h3 className="text-base font-bold">Lá có thể giúp gì cho bạn?</h3>
          <p className="text-sm leading-relaxed text-muted">Cho Lá biết loại da, sản phẩm bạn cần và ngân sách để nhận gợi ý từ cửa hàng.</p>
        </div>
        {!messages.length && <div className="grid gap-2">{suggestions.map(item => <button className={secondaryButton + ' justify-between text-left'} key={item} onClick={() => send(item)}>{item}<ArrowRight size={14} className="shrink-0"/></button>)}</div>}
        {messages.map((message, index) => <div className={'rounded-xl p-3 text-sm leading-relaxed wrap-anywhere ' + (message.role === 'user' ? 'ml-auto max-w-[90%] bg-brand text-white' : 'mr-auto max-w-full border border-line bg-canvas')} key={index}>
          <p>{message.text}</p>
          {message.mode && <small className="mt-1 block text-xs text-muted">{message.mode === 'ai' ? 'Đề xuất có hỗ trợ AI' : 'Gợi ý theo danh mục'}</small>}
          {message.recommendations?.map(({ product, reason }) => <div className="mt-2 grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-line bg-white p-1.5" key={product.id}>
            <button className="size-11 cursor-pointer overflow-hidden rounded-md bg-mint" onClick={() => onOpen(product)} aria-label={'Xem ' + product.name}><ProductImage product={product} className="size-full object-contain"/></button>
            <div className="min-w-0">
              <button className="cursor-pointer rounded-sm text-left text-sm font-bold wrap-anywhere hover:text-brand-hover" onClick={() => onOpen(product)}>{product.name}</button>
              <span className="block text-sm font-semibold text-rose">{money(product.price)}</span><small className="block text-muted">{reason}</small>
            </div>
            <button className={iconButton + ' bg-mint'} onClick={() => onAdd(product)} aria-label={'Thêm vào giỏ ' + product.name}><ShoppingBag size={16}/></button>
          </div>)}
        </div>)}
        {pending && <p className="text-sm text-muted" role="status">Đang tìm sản phẩm phù hợp…</p>}
        <div ref={bottom}/>
      </div>
      <form className="flex shrink-0 gap-2 border-t border-line px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" onSubmit={event => { event.preventDefault(); send(draft) }}>
        <input className={field + ' flex-1'} aria-label="Nội dung tư vấn" placeholder="Nhập nhu cầu của bạn…" value={draft} maxLength={500} onChange={event => setDraft(event.target.value)}/>
        <button className={primaryButton + ' shrink-0'} aria-label="Gửi tin nhắn" disabled={pending || !draft.trim()}><Send size={18}/></button>
      </form>
      {messages.length > 0 && <button className={textLink + ' shrink-0 self-center'} disabled={pending} onClick={() => { setMessages([]); setDraft('') }}>Cuộc tư vấn mới</button>}
    </div>
  </Overlay>
}

export function useAssistant() {
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [pendingChat, setPendingChat] = useState(false)

  async function send(text) {
    const message = text.trim()
    if (!message || pendingChat) return
    const next = [...messages, { role: 'user', text: message }]
    setMessages(next)
    setDraft('')
    setPendingChat(true)
    try {
      const response = await request('/assistant', { method: 'POST', data: { messages: next.filter(entry => entry.role === 'user').slice(-6).map(entry => entry.text) } })
      setMessages([...next, { role: 'assistant', ...response }])
    } catch (error) {
      setMessages([...next, { role: 'assistant', text: error.message || 'Chưa thể kết nối. Bạn hãy thử lại.' }])
    } finally { setPendingChat(false) }
  }


  return { messages, setMessages, draft, setDraft, pending: pendingChat, send }
}
