import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, CircleCheck, Heart, Search, Sparkles, X } from 'lucide-react'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import '@fontsource-variable/playfair-display'
import '@fontsource-variable/playfair-display/wght-italic.css'
import { request } from '../../shared/api.js'
import { freeShippingMinimum, maxOrderLines, maxOrderQuantity, money, standardShippingFee } from '../../shared/commerce.js'
import { iconButton, primaryButton, textLink } from '../../shared/ui-styles.js'
import { Assistant, useAssistant } from './assistant'
import { catalogResults } from './catalog'
import { CatalogFilters } from './catalog-filters'
import { useCatalogRoute } from './catalog-route'
import { Cart } from './checkout'
import { Header } from './header'
import { Benefits, Categories, Hero, RoutineCard } from './home'
import { useProductRoute } from './product-route'
import { CompactProducts, Comparison, CompareTray, ProductCard, ProductDetails } from './products'
import { useStored } from './storage'
import { Tracking } from './tracking'
import { Empty, Logo, Overlay, panelScroll, sectionTitle, storeContainer } from './ui'
import './style.css'

const policyInfo = {
  shipping: ['Giao hàng', `Cửa hàng miễn phí vận chuyển cho đơn từ ${money(freeShippingMinimum)}. Đơn dưới mức này có phí ${money(standardShippingFee)}. Thanh toán khi nhận hàng.`],
  returns: ['Đổi trả', 'Đổi trả sản phẩm lỗi trong 7 ngày kể từ khi nhận hàng. Giữ sản phẩm và thông tin đơn để cửa hàng kiểm tra.'],
}
function App() {
  const [catalog, setCatalog] = useState({ products: [], categories: [] })
  const [load, setLoad] = useState('loading')
  const { filters, update } = useCatalogRoute()
  const { filter, search } = filters
  const [query, setQuery] = useState(search)
  const [menu, setMenu] = useState(false)
  const [slide, setSlide] = useState(0)
  const [cart, setCart] = useStored('cart', {})
  const [quote, setQuote] = useStored('cart-quote', null)
  const [favorites, setFavorites] = useStored('favorites', [])
  const [comparison, setComparison] = useStored('comparison', [])
  const [recentIds, setRecentIds] = useStored('recent-products', [])
  const [activePanel, setActivePanel] = useState(null)
  const { productId, openProduct, closeProduct } = useProductRoute()
  const [trackingCode, setTrackingCode] = useState('')
  const [toast, setToast] = useState('')
  const assistant = useAssistant()
  const productSection = useRef(null)
  const menuRef = useRef(null)
  const notification = useRef(null)
  const catalogRequest = useRef(null)

  async function refresh() {
    catalogRequest.current?.abort()
    const controller = new AbortController()
    catalogRequest.current = controller
    try {
      const result = await request('/catalog', { signal: controller.signal })
      setCatalog(result)
      setLoad('ready')
      const activeIds = new Set(result.products.map(product => product.id))
      setCart(items => {
        const valid = Object.entries(items).filter(([id, quantity]) => activeIds.has(Number(id)) && Number.isInteger(quantity) && quantity > 0)
        return valid.length === Object.keys(items).length ? items : Object.fromEntries(valid)
      })
      setComparison(items => items.filter(id => activeIds.has(id)))
    } catch {
      if (!controller.signal.aborted) setLoad(current => current === 'ready' ? current : 'error')
    }
  }
  useEffect(() => {
    refresh()
    window.addEventListener('focus', refresh)
    return () => {
      catalogRequest.current?.abort()
      window.removeEventListener('focus', refresh)
    }
  }, [])
  useEffect(() => () => clearTimeout(notification.current), [])
  useEffect(() => setQuery(search), [search])
  useEffect(() => {
    if (load === 'ready' && location.pathname === '/' && filter !== 'home') {
      productSection.current?.scrollIntoView({ block: 'start' })
    }
  }, [load])
  useEffect(() => {
    if (!menu) return
    const close = event => {
      if (event.key === 'Escape' || (event.type === 'pointerdown' && !menuRef.current?.contains(event.target))) setMenu(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [menu])
  function notify(message) {
    setToast(message)
    clearTimeout(notification.current)
    notification.current = setTimeout(() => setToast(''), 3000)
  }
  function browse(id) {
    update({ filter: id }, true)
    setQuery('')
    setMenu(false)
    if (id === 'home') window.scrollTo({ top: 0, behavior: 'smooth' })
    else requestAnimationFrame(() => productSection.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  function searchProducts(event) {
    event.preventDefault()
    update({ filter: 'all', search: query.trim().slice(0, 120) }, true)
    requestAnimationFrame(() => productSection.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  function add(product, quantity = 1) {
    const listed = catalog.products.find(item => item.id === product.id)
    const limit = Math.min(listed?.stock ?? 0, maxOrderQuantity)
    if (!cart[product.id] && Object.keys(cart).length >= maxOrderLines) {
      notify(`Giỏ hàng đã có tối đa ${maxOrderLines} mặt hàng.`)
      return
    }
    if (!limit || (cart[product.id] ?? 0) >= limit) {
      notify('Số lượng trong giỏ đã đạt giới hạn tồn kho.')
      return
    }
    setCart(items => ({ ...items, [product.id]: Math.min((items[product.id] ?? 0) + quantity, limit) }))
    notify('Đã thêm sản phẩm vào giỏ hàng.')
  }
  function changeQuantity(id, quantity) {
    setCart(items => {
      if (quantity > 0) return { ...items, [id]: quantity }
      const updated = { ...items }
      delete updated[id]
      return updated
    })
  }
  function receiveOrder(receipt) {
    setQuote(null)
    setCart(items => {
      const remaining = { ...items }
      for (const line of receipt.items) {
        const quantity = (remaining[line.productId] ?? 0) - line.quantity
        if (quantity > 0) remaining[line.productId] = quantity
        else delete remaining[line.productId]
      }
      return remaining
    })
    refresh()
  }
  function trackOrder(code = '') {
    setTrackingCode(code)
    setActivePanel('tracking')
  }
  function like(id) {
    setFavorites(items => items.includes(id) ? items.filter(item => item !== id) : [...items, id])
  }
  function toggleCompare(id) {
    if (!comparison.includes(id) && comparison.length >= 3) {
      notify('Bạn có thể so sánh tối đa 3 sản phẩm.')
      return
    }
    setComparison(items => items.includes(id) ? items.filter(item => item !== id) : items.length < 3 ? [...items, id] : items)
  }
  const { productMatches, title } = catalogResults(catalog, filters)
  const cartItems = catalog.products.filter(product => cart[product.id]).map(product => ({ ...product, quantity: cart[product.id] }))
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0)
  const likedItems = catalog.products.filter(product => favorites.includes(product.id))
  const comparisonItems = comparison.map(id => catalog.products.find(product => product.id === id)).filter(Boolean)
  const brands = [...new Set(catalog.products.map(product => product.brand))].sort((a, b) => a.localeCompare(b, 'vi'))
  const productsById = new Map(catalog.products.map(product => [product.id, product]))
  const selectedProduct = productsById.get(productId)
  const related = selectedProduct ? catalog.products.filter(product =>
    product.category === selectedProduct.category && product.id !== selectedProduct.id).slice(0, 3) : []
  const recentProducts = recentIds.map(id => productsById.get(id)).filter(Boolean)
  const productName = selectedProduct?.name
  const viewedId = selectedProduct?.id
  useEffect(() => {
    if (viewedId) {
      setRecentIds(current => current[0] === viewedId ? current : [viewedId, ...current.filter(id => id !== viewedId)].slice(0, 6))
    }
  }, [viewedId])
  useEffect(() => {
    if (!productName) return
    const original = document.title
    document.title = productName + ' | Lá Beauty'
    return () => { document.title = original }
  }, [productName])
  const openAssistant = () => setActivePanel('assistant')
  const closePanel = () => setActivePanel(null)
  const home = event => { event.preventDefault(); browse('home') }
  const productGrid = 'grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
  const floatingBottom = comparisonItems.length ? 'bottom-20' : 'bottom-[max(0.75rem,env(safe-area-inset-bottom))]'

  return <>
    <Header
      categories={catalog.categories} filter={filter} browse={browse} menu={menu} setMenu={setMenu} menuRef={menuRef} home={home}
      query={query} setQuery={setQuery} searchProducts={searchProducts} onClearSearch={() => search ? browse('all') : setQuery('')}
      onAssistant={openAssistant} onTrack={() => trackOrder()} onFavorites={() => setActivePanel('favorites')} onCart={() => setActivePanel('cart')}
      likedCount={likedItems.length} cartCount={cartCount} />
    <main className={storeContainer + ' pt-3 pb-24 sm:pt-5'}>
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,0.3fr)] lg:gap-4">
        <Hero slide={slide} onSlide={setSlide} onBrowse={browse} />
        <RoutineCard onStart={message => { openAssistant(); if (!assistant.pending) assistant.setDraft(message) }} />
      </div>
      <Benefits onAssistant={openAssistant} />
      {catalog.categories.length > 0 && <Categories categories={catalog.categories} onBrowse={browse} />}
      <section ref={productSection} className="mt-8 scroll-mt-4 sm:mt-12" id="san-pham">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2"><div className="min-w-0"><h2 className={sectionTitle}>{title}</h2>
          <p className="mt-1 text-sm wrap-anywhere text-muted">{search ? `“${search}” · ${productMatches.length} sản phẩm` : filter === 'home' ? 'Những lựa chọn nổi bật tại Lá Beauty.' : productMatches.length + ' sản phẩm'}</p></div>
          {filter === 'home' && <button className={textLink} onClick={() => browse('all')}>Xem tất cả <ArrowRight size={16} /></button>}
        </div>
        {filter !== 'home' && <CatalogFilters brands={brands} filters={filters} update={update} notify={notify} />}
        {load === 'loading' ? <div className={productGrid} aria-label="Đang tải sản phẩm">{[1, 2, 3, 4, 5].map(value => <div key={value} className="min-h-64 rounded-xl bg-mint motion-safe:animate-pulse" />)}</div>
          : load === 'error' ? <Empty title="Chưa tải được danh mục" text="Kết nối tới cửa hàng đang gián đoạn."><button className={primaryButton} onClick={refresh}>Thử lại</button></Empty>
            : productMatches.length ? <div className={productGrid}>{productMatches.map(product => <ProductCard key={product.id} product={product} liked={favorites.includes(product.id)} compared={comparison.includes(product.id)} onCompare={toggleCompare} onLike={like} onOpen={openProduct} onAdd={add} />)}</div>
              : <Empty icon={Search} title="Chưa tìm thấy sản phẩm" text="Thử từ khóa khác hoặc xem tất cả sản phẩm."><button className={primaryButton} onClick={() => browse('all')}>Xem tất cả</button></Empty>}
      </section>
      {filter === 'home' && recentProducts.length > 0 && <section className="mt-8 sm:mt-12">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className={sectionTitle}>Đã xem gần đây</h2><button className={textLink} onClick={() => setRecentIds([])}>Xóa lịch sử</button></div>
        <CompactProducts items={recentProducts} onOpen={openProduct} />
      </section>}
      <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-mint p-4 sm:mt-12 sm:p-6">
        <div className="flex min-w-0 flex-1 basis-56 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-brand sm:size-12"><Sparkles size={23} strokeWidth={1.5} /></span>
          <div className="min-w-0"><h2 className={sectionTitle}>Bạn đang phân vân nên chọn gì?</h2><p className="mt-1 text-sm leading-relaxed text-muted">Chia sẻ nhu cầu để Lá gợi ý những sản phẩm phù hợp với ngân sách của bạn.</p></div>
        </div>
        <button className={primaryButton} onClick={openAssistant}>Bắt đầu tư vấn<ArrowRight size={17} /></button>
      </section>
    </main>
    <footer className="bg-brand pb-20 text-white sm:pb-16">
      <div className={storeContainer + ' flex flex-wrap items-center justify-between gap-4 py-6 sm:py-8'}>
        <div><Logo onClick={home} light /><p className="mt-1 text-sm text-white/80">Mỹ phẩm và chăm sóc da chọn lọc.</p></div>
        <div className="flex flex-wrap gap-x-4 text-sm text-white/90 [&>*]:inline-flex [&>*]:min-h-11 [&>*]:cursor-pointer [&>*]:items-center [&>*]:rounded-sm [&>*:hover]:underline [&>*:focus-visible]:outline-white"><button onClick={() => browse('all')}>Sản phẩm</button><button onClick={() => setActivePanel('shipping')}>Giao hàng</button><button onClick={() => setActivePanel('returns')}>Đổi trả</button><a href="/admin/">Quản trị cửa hàng</a></div>
      </div>
      <div className={storeContainer + ' border-t border-white/20 py-4 text-xs text-white/80'}>© {new Date().getFullYear()} Lá Beauty <span>·</span> Dự án cửa hàng mỹ phẩm</div>
    </footer>
    <button className={'fixed right-3 z-20 inline-flex size-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand text-sm font-semibold text-white shadow-lg hover:bg-brand-hover sm:right-6 sm:w-auto sm:px-4 ' + floatingBottom} aria-label="Hỏi Lá" onClick={openAssistant}><Sparkles size={19} /><span className="hidden sm:inline">Hỏi Lá</span></button>
    {comparisonItems.length > 0 && <CompareTray products={comparisonItems} onRemove={toggleCompare} onOpen={() => setActivePanel('comparison')} />}
    {activePanel === 'cart' && <Cart items={cartItems} quote={quote} setQuote={setQuote} demo={catalog.demo} onClose={closePanel} onChange={changeQuantity} onReceipt={receiveOrder} onTrack={trackOrder} refresh={refresh} />}
    {activePanel === 'tracking' && <Tracking initialCode={trackingCode} onClose={closePanel} />}
    {activePanel === 'assistant' && <Assistant {...assistant} onClose={closePanel} onOpen={openProduct} onAdd={add} notice={!productId && toast} />}
    {activePanel === 'favorites' && <Overlay title="Sản phẩm yêu thích" icon={Heart} onClose={closePanel} drawer notice={!productId && toast}><div className={panelScroll}>
      {likedItems.length ? <div className="grid grid-cols-2 gap-2.5 sm:gap-3">{likedItems.map(product => <ProductCard key={product.id} product={product} liked compared={comparison.includes(product.id)} onCompare={toggleCompare} onLike={like} onOpen={openProduct} onAdd={add} />)}</div>
        : <Empty icon={Heart} title="Bạn chưa lưu sản phẩm nào" text="Chọn biểu tượng trái tim trên sản phẩm để lưu lại." />}
    </div></Overlay>}
    {policyInfo[activePanel] && <Overlay title={policyInfo[activePanel][0]} onClose={closePanel}><p className="p-4 text-sm leading-relaxed text-muted sm:p-5">{policyInfo[activePanel][1]}</p></Overlay>}
    {activePanel === 'comparison' && <Comparison products={comparisonItems} categories={catalog.categories} onClose={closePanel} onOpen={openProduct} onAdd={add} notice={!productId && toast} />}
    {selectedProduct && <ProductDetails key={selectedProduct.id} product={selectedProduct} related={related} onOpen={openProduct} onClose={closeProduct} onAdd={add} liked={favorites.includes(selectedProduct.id)} onLike={like} notice={toast} />}
    {productId && !selectedProduct && load === 'ready' && <Overlay title="Sản phẩm không khả dụng" onClose={closeProduct}><Empty title="Sản phẩm đã ngừng hiển thị"><button className={primaryButton} onClick={closeProduct}>Về cửa hàng</button></Empty></Overlay>}
    {toast && !activePanel && !productId && <div className="fixed inset-x-2 bottom-18 z-40 mx-auto flex w-fit max-w-[calc(100%-1rem)] items-center gap-2 rounded-xl border border-line bg-white py-1 pr-1 pl-3 text-sm font-semibold text-brand shadow-lg sm:bottom-20" role="status"><CircleCheck size={19} className="shrink-0" /><span className="min-w-0 wrap-anywhere">{toast}</span><button className={iconButton} onClick={() => setToast('')} aria-label="Đóng thông báo"><X size={16} /></button></div>}
  </>
}

createRoot(document.getElementById('root')).render(<App />)
