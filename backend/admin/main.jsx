import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUpRight, ChevronRight, CircleCheck, LayoutDashboard, Leaf, LogOut, Menu, Package, Plus, ShoppingBag, Tag, X } from 'lucide-react'
import { iconButton, primaryButton } from '../../shared/ui-styles.js'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import { adminRequest } from './api'
import { Login } from './login'
import { Inventory } from './inventory'
import { OrderDetails, OrderList } from './orders'
import { Overview } from './overview'
import { ProductEditor, ProductList } from './products'
import { Promotions } from './promotions'
import { Blank, Logo } from './ui'
import './style.css'

const pageNames = { overview: 'Tổng quan', products: 'Sản phẩm', orders: 'Đơn hàng', promotions: 'Ưu đãi' }
const nav = [['overview', LayoutDashboard], ['products', Package], ['orders', ShoppingBag], ['promotions', Tag]]

function Admin() {
  const [session, setSession] = useState(null)
  const [page, setPage] = useState('overview')
  const [catalog, setCatalog] = useState({ products: [], categories: [] })
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [edit, setEdit] = useState(null)
  const [currentOrder, setCurrentOrder] = useState(null)
  const [inventoryId, setInventoryId] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [statusError, setStatusError] = useState('')
  const [pendingStatus, setPendingStatus] = useState([])
  const [mobileMenu, setMobileMenu] = useState(false)
  const timer = useRef(null)
  const dataRequest = useRef(null)
  const menuButton = useRef(null)
  const currentNav = useRef(null)
  async function loadSession() {
    setError('')
    try { setSession(await adminRequest('/session')) }
    catch { setError('Kết nối trang quản trị bị gián đoạn.') }
  }
  async function loadData({ background = false } = {}) {
    dataRequest.current?.abort()
    const controller = new AbortController()
    dataRequest.current = controller
    if (!background) setLoading(true)
    setError('')
    try {
      const options = { signal: controller.signal }
      const [current, saved] = await Promise.all([adminRequest('/catalog', options), adminRequest('/orders', options)])
      setCatalog(current)
      setOrders(saved.orders)
    } catch (failure) {
      if (!controller.signal.aborted) {
        if (failure.status === 401) setSession(current => ({ ...current, authenticated: false }))
        else setError(failure.message)
      }
    } finally { if (!controller.signal.aborted) setLoading(false) }
  }
  useEffect(() => {
    loadSession()
    return () => {
      dataRequest.current?.abort()
      clearTimeout(timer.current)
    }
  }, [])
  useEffect(() => { if (session?.authenticated) loadData() }, [session?.authenticated])
  useEffect(() => {
    if (!mobileMenu) return
    currentNav.current?.focus()
    const closeOnEscape = event => {
      if (event.key === 'Escape') {
        setMobileMenu(false)
        menuButton.current?.focus()
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [mobileMenu])
  function go(destination) {
    setPage(destination)
    setMobileMenu(false)
    setStatusError('')
    if (session?.authenticated && destination !== 'promotions') loadData({ background: true })
  }
  function saved(product) {
    setEdit(null)
    announce(product.active ? 'Đã lưu. Sản phẩm đang hiển thị trên cửa hàng.' : 'Đã lưu sản phẩm dưới dạng bản nháp.')
    loadData()
  }
  function announce(message) {
    setNotice(message)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setNotice(''), 3500)
  }
  function updateOrder(updated) {
    setOrders(current => current.map(order => order.code === updated.code ? { ...order, status: updated.status } : order))
    if (updated.status === 'cancelled') loadData({ background: true })
  }
  function updateStock(updated) {
    setCatalog(current => ({
      ...current, products: current.products.map(item => item.id === updated.id && item.version <= updated.version ? { ...item, ...updated } : item),
    }))
  }
  async function changeStatus(product) {
    setStatusError('')
    setPendingStatus(ids => [...ids, product.id])
    try {
      const updated = await adminRequest('/products/' + product.id + '/status', {
        method: 'PATCH', data: { active: !product.active, version: product.version },
      })
      setCatalog(current => ({ ...current, products: current.products.map(item => item.id === updated.id ? updated : item) }))
      announce(updated.active ? 'Đã đăng sản phẩm lên cửa hàng.' : 'Đã chuyển sản phẩm về bản nháp.')
    } catch (failure) {
      if (failure.status === 401) setSession(current => ({ ...current, authenticated: false }))
      else if (failure.status === 409) {
        try {
          setCatalog(await adminRequest('/catalog'))
          setStatusError('Sản phẩm vừa thay đổi. Danh sách đã cập nhật, bạn có thể thử lại.')
        } catch { setStatusError(failure.message) }
      } else setStatusError(failure.message)
    } finally {
      setPendingStatus(ids => ids.filter(id => id !== product.id))
    }
  }
  async function logout() {
    try {
      await adminRequest('/logout', { method: 'POST' })
      dataRequest.current?.abort()
      setSession(current => ({ ...current, authenticated: false }))
      setCurrentOrder(null)
      setInventoryId(null)
      setOrders([])
      setPage('overview')
    } catch (failure) { setError(failure.message) }
  }
  if (!session) return <main className="grid min-h-dvh content-center justify-items-center gap-3 p-5 text-center"><span className="rounded-xl bg-brand p-3"><Logo/></span>{error ? <><p role="alert">{error}</p><button className={primaryButton} onClick={loadSession}>Thử lại</button></> : <p>Đang tải trang quản trị…</p>}</main>
  if (!session.authenticated) return <Login demo={session.demo} storefrontUrl={session.storefrontUrl} onLogin={() => setSession(current => ({ ...current, authenticated: true }))}/>
  const navLink = 'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-semibold text-white/90 hover:bg-white/10 focus-visible:outline-white aria-[current=page]:bg-white/15 aria-[current=page]:text-white'
  return <div className="min-h-dvh lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)]">
    {mobileMenu && <button type="button" className="fixed inset-0 top-14 z-10 bg-ink/40 lg:hidden" aria-label="Đóng menu quản trị" tabIndex={-1} onClick={() => { setMobileMenu(false); menuButton.current?.focus() }}/>}
    <aside id="admin-menu" className={'fixed inset-y-0 top-14 left-0 z-20 w-64 max-w-[calc(100%-3rem)] flex-col gap-5 overflow-y-auto bg-brand p-3 text-white lg:sticky lg:top-0 lg:z-0 lg:flex lg:h-dvh lg:w-auto lg:max-w-none lg:p-4 ' + (mobileMenu ? 'flex' : 'hidden')}>
      <Logo/>
      <nav className="grid gap-1" aria-label="Điều hướng quản trị">{nav.map(([id, Icon]) => <button className={navLink} ref={page === id ? currentNav : undefined} aria-current={page === id ? 'page' : undefined} key={id}
        onClick={() => { if (mobileMenu) menuButton.current?.focus(); go(id) }}><Icon size={19}/>{pageNames[id]}</button>)}</nav>
      <div className="mt-auto grid gap-1 border-t border-white/20 pt-3"><a className={navLink} href={session.storefrontUrl}><ArrowUpRight size={18}/>Xem cửa hàng</a><button className={navLink} onClick={logout}><LogOut size={18}/>Đăng xuất</button></div>
    </aside>
    <div className="min-w-0">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-white px-2 sm:px-5 lg:static">
        <button ref={menuButton} className={iconButton + ' lg:hidden'} onClick={() => setMobileMenu(!mobileMenu)} aria-expanded={mobileMenu} aria-controls="admin-menu" aria-label="Menu quản trị"><Menu size={22}/></button>
        <div className="flex min-w-0 grow items-center gap-2 text-sm"><span className="hidden text-muted sm:inline">Quản trị</span><ChevronRight className="hidden shrink-0 text-muted sm:block" size={14}/><strong className="truncate">{pageNames[page]}</strong></div>
        <span className="flex shrink-0 items-center gap-2 text-xs font-semibold text-muted"><span className="grid size-8 place-items-center rounded-lg bg-mint text-brand"><Leaf size={16}/></span><span className="hidden sm:inline">Quản trị viên</span></span>
      </header>
      <main className="mx-auto min-w-0 max-w-[100rem] px-3 py-5 sm:px-5 lg:px-6 lg:py-7">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{pageNames[page]}</h1>
          <p className="mt-1 text-sm text-muted">{{ overview: 'Tình hình sản phẩm, đơn hàng và tồn kho của cửa hàng.', products: 'Quản lý sản phẩm, nhập xuất kho và theo dõi biến động tồn.', orders: 'Xác nhận và theo dõi đơn từ lúc tiếp nhận đến khi giao xong.', promotions: 'Tạo mã giảm giá và theo dõi lượt sử dụng.' }[page]}</p></div>
          {(page === 'overview' || page === 'products') && <button className={primaryButton} disabled={!catalog.categories.length} onClick={() => setEdit({ product: null })}><Plus size={18}/>Thêm sản phẩm</button>}
        </div>
        {page === 'promotions' ? <Promotions/>
          : error ? <Blank><p role="alert">{error}</p><button className={primaryButton} onClick={() => loadData()}>Thử lại</button></Blank>
          : loading ? <Blank>Đang tải dữ liệu…</Blank>
          : page === 'products' ? <ProductList {...catalog} onEdit={product => setEdit({ product })} onInventory={setInventoryId} onStatus={changeStatus} pendingStatus={pendingStatus} statusError={statusError}/>
            : page === 'orders' ? <OrderList orders={orders} onOpen={setCurrentOrder}/>
              : <Overview products={catalog.products} orders={orders} go={go} onEdit={product => setEdit({ product })}/>}
      </main>
    </div>
    {edit && <ProductEditor key={edit.product?.id ?? 'new'} product={edit.product} categories={catalog.categories} onClose={() => setEdit(null)} onSave={saved}/>}
    {currentOrder && <OrderDetails key={currentOrder} code={currentOrder} onClose={() => setCurrentOrder(null)} onUpdate={updateOrder}/>}
    {inventoryId && <Inventory key={inventoryId} id={inventoryId} onClose={() => setInventoryId(null)} onStock={updateStock}/>}
    {notice && <div className="fixed right-3 bottom-3 z-40 flex max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-xl border border-line bg-white py-1 pr-1 pl-3 text-sm font-semibold text-brand shadow-lg" role="status"><CircleCheck size={18} className="shrink-0"/><span className="min-w-0 wrap-anywhere">{notice}</span><button className={iconButton} aria-label="Đóng thông báo" onClick={() => setNotice('')}><X size={16}/></button></div>}
  </div>
}

createRoot(document.getElementById('root')).render(<Admin/>)
