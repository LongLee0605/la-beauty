import { ChevronDown, ChevronRight, Flame, Grid2X2, Heart, Menu, PackageSearch, Search, ShoppingBag, Sparkles, Truck, X } from 'lucide-react'
import { freeShippingMinimum, money } from '../../shared/commerce.js'
import { iconButton, primaryButton } from '../../shared/ui-styles.js'
import { Logo, storeContainer } from './ui'

const tabs = [
  { id: 'home', label: 'Trang chủ' }, { id: 'skin', label: 'Chăm sóc da' }, { id: 'makeup', label: 'Trang điểm' },
  { id: 'body', label: 'Chăm sóc cơ thể' }, { id: 'brands', label: 'Thương hiệu' }, { id: 'sale', label: 'Ưu đãi' },
]

export function Header({
  categories, filter, browse, menu, setMenu, menuRef, home,
  query, setQuery, searchProducts, onClearSearch, onAssistant, onTrack, onFavorites, onCart, likedCount, cartCount,
}) {
  const menuItem = 'flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-left text-sm hover:bg-mint'
  const counter = 'absolute top-0 right-0 grid min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] leading-4 font-bold text-white tabular-nums'
  return <header className="bg-white">
      <div className="flex min-h-8 flex-wrap items-center justify-center gap-x-1.5 bg-brand px-2 py-1.5 text-center text-[11px] text-white sm:text-xs">
        <Truck size={15} className="shrink-0"/> Miễn phí giao hàng cho đơn từ <strong>{money(freeShippingMinimum)}</strong>
      </div>
      <div className={storeContainer + ' grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-1 gap-y-2 py-2 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-x-5 md:py-3'}>
        <Logo onClick={home}/>
        <form onSubmit={searchProducts} className="col-span-full row-start-2 flex min-w-0 items-center gap-1 rounded-xl border border-line bg-canvas p-1 pl-3 text-muted focus-within:border-brand md:col-span-1 md:col-start-2 md:row-start-1">
          <Search size={18} className="shrink-0"/>
          <input aria-label="Tìm kiếm sản phẩm" className="min-w-0 flex-1 px-1.5 text-base text-ink focus-visible:outline-none sm:text-sm" placeholder="Tìm sản phẩm, thương hiệu…" value={query} maxLength={120} onChange={event => setQuery(event.target.value)}/>
          {query && <button type="button" className={iconButton} aria-label="Xóa tìm kiếm" onClick={onClearSearch}><X size={16}/></button>}
          <button className={primaryButton + ' shrink-0'} type="submit" aria-label="Tìm kiếm">Tìm kiếm</button>
        </form>
        <div className="col-start-2 row-start-1 flex items-center gap-0.5 sm:gap-1 md:col-start-3">
          <button className={iconButton + ' bg-mint lg:flex lg:w-auto lg:items-center lg:gap-2 lg:px-3'} aria-label="Tư vấn AI" onClick={onAssistant}>
            <Sparkles size={18}/><span className="hidden text-sm font-semibold lg:inline">Tư vấn AI</span>
          </button>
          <button className={iconButton} onClick={onTrack} aria-label="Tra cứu đơn hàng" title="Tra cứu đơn hàng"><PackageSearch size={21}/></button>
          <button className={iconButton + ' relative'} onClick={onFavorites} aria-label="Sản phẩm yêu thích"><Heart size={21}/>{likedCount > 0 && <span className={counter}>{likedCount}</span>}</button>
          <button className={iconButton + ' relative'} onClick={onCart} aria-label={'Giỏ hàng, ' + cartCount + ' sản phẩm'}><ShoppingBag size={21}/><span className={counter}>{cartCount}</span></button>
        </div>
      </div>
      <div className="border-y border-line"><div className={storeContainer + ' flex min-w-0 items-center gap-2 py-1 md:gap-5'}>
        <div className="relative shrink-0" ref={menuRef}>
          <button type="button" className={primaryButton} aria-expanded={menu} aria-controls={menu ? 'catalog-menu' : undefined} onClick={() => setMenu(value => !value)}><Grid2X2 size={16}/><span>Danh mục</span><ChevronDown className="hidden size-4 sm:block"/></button>
          {menu && <div id="catalog-menu" className="absolute top-full left-0 z-20 mt-2 w-56 max-w-[calc(100vw-1.5rem)] rounded-xl border border-line bg-white p-1.5 shadow-lg">
            <button className={menuItem} onClick={() => browse('all')}><Menu size={16}/>Tất cả sản phẩm<ChevronRight size={15}/></button>
            {categories.map(category => <button className={menuItem} key={category.id} onClick={() => browse(category.id)}><span>{category.name}</span><ChevronRight size={15}/></button>)}
          </div>}
        </div>
        <nav className="flex min-w-0 grow gap-1 overflow-x-auto overscroll-x-contain p-1 sm:gap-3" aria-label="Điều hướng cửa hàng">
          {tabs.map(tab => <button key={tab.id} className={'inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-semibold whitespace-nowrap hover:bg-mint aria-[current=page]:bg-mint aria-[current=page]:text-brand sm:text-sm ' + (tab.id === 'sale' ? 'text-rose' : 'text-muted')}
            onClick={() => browse(tab.id)} aria-current={filter === tab.id ? 'page' : undefined}>{tab.id === 'sale' && <Flame size={15}/>} {tab.label}</button>)}
        </nav>
      </div></div>
    </header>
}
