import { ArrowRight, BadgeCheck, ChevronLeft, ChevronRight, Droplets, FlaskConical, Flower2, Leaf, Paintbrush, RotateCcw, Sparkles, Sun, Truck } from 'lucide-react'
import { freeShippingMinimum, money } from '../../shared/commerce.js'
import { iconButton, primaryButton, textLink } from '../../shared/ui-styles.js'
import { sectionTitle } from './ui'

const slides = [
  {
    label: 'CHĂM DA CÓ CHỌN LỌC', first: 'Đẹp theo cách', second: 'của làn da.',
    description: 'Tìm những sản phẩm chăm sóc da phù hợp với bạn và xây dựng thói quen làm đẹp mỗi ngày.',
    button: 'Khám phá ngay', image: '/images/hero-spring.webp', category: 'all',
  },
  {
    label: 'DƯỠNG DA MỖI NGÀY', first: 'Chăm da dịu nhẹ', second: 'từ bước đầu.',
    description: 'Khám phá các lựa chọn cấp ẩm cho da khô, da nhạy cảm và quy trình dưỡng da hằng ngày.',
    button: 'Xem sản phẩm dưỡng ẩm', image: '/media/moisturizer.webp', category: 'moisture',
  },
]
export function Hero({ slide, onSlide, onBrowse }) {
  const item = slides[slide]
  const carouselButton = iconButton + ' rounded-full border border-white/70 bg-white/80 enabled:hover:bg-white'
  return <section className={'relative grid min-w-0 overflow-hidden rounded-2xl md:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:rounded-3xl ' + (slide === 0 ? 'bg-sand' : 'bg-mint')} aria-label="Bộ sưu tập nổi bật">
    <div className="grid min-w-0 content-center justify-items-start gap-4 px-5 pt-6 pb-5 sm:px-8 sm:py-8 lg:px-9 lg:py-10 xl:px-12" key={item.label}>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/65 px-3 py-1.5 text-[10px] font-bold tracking-wider text-brand"><Leaf size={13}/>{item.label}</span>
      <h1 className="font-display text-[clamp(2.25rem,6vw,3.4rem)] leading-[1.05] font-medium tracking-tight text-balance text-brand md:text-[clamp(2.5rem,4.25vw,3.85rem)]">{item.first}<br/><em className="text-brand-hover">{item.second}</em></h1>
      <p className="max-w-sm text-sm leading-relaxed text-muted sm:text-base">{item.description}</p>
      <button className={primaryButton} onClick={() => onBrowse(item.category)}>{item.button}<ArrowRight size={17}/></button>
    </div>
    <div className="relative min-h-56 sm:min-h-72 md:min-h-88" key={item.image}>
      <img className={'absolute inset-0 size-full ' + (slide === 0 ? 'object-cover object-[65%_center]' : 'object-contain p-7 mix-blend-multiply')} src={item.image} alt="" fetchPriority={slide === 0 ? 'high' : 'auto'}/>
      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-full bg-white/80 px-1">
          {slides.map((entry, index) => <button key={entry.label} className="group grid size-11 cursor-pointer place-items-center rounded-full" aria-label={'Bộ sưu tập ' + (index + 1)} aria-pressed={index === slide} onClick={() => onSlide(index)}><span className="h-1.5 w-2 rounded-full bg-muted transition-all group-aria-pressed:w-5 group-aria-pressed:bg-brand motion-reduce:transition-none"/></button>)}
        </div>
        <div className="flex items-center gap-2">
          <button className={carouselButton} aria-label="Bộ sưu tập trước" onClick={() => onSlide((slide + slides.length - 1) % slides.length)}><ChevronLeft size={18}/></button>
          <button className={carouselButton} aria-label="Bộ sưu tập tiếp theo" onClick={() => onSlide((slide + 1) % slides.length)}><ChevronRight size={18}/></button>
        </div>
      </div>
    </div>
  </section>
}

export function RoutineCard({ onStart }) {
  const choice = 'flex min-h-11 min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg border border-white/30 px-3 py-2 text-left text-xs font-semibold hover:bg-white/15 sm:text-sm'
  return <aside className="flex min-w-0 flex-col gap-3 rounded-2xl bg-linear-to-br from-brand-hover to-brand p-4 text-white sm:p-6 lg:rounded-3xl" aria-label="Tư vấn chăm sóc da">
    <span className="grid size-10 place-items-center rounded-xl bg-white/15 text-sand"><Sparkles size={22}/></span>
    <h2 className="font-display text-2xl leading-tight sm:text-3xl">Làn da của bạn cần gì?</h2>
    <p className="max-w-prose text-sm leading-relaxed text-white/85">Chọn mối quan tâm để Lá gợi ý sản phẩm theo nhu cầu và ngân sách.</p>
    <div className="mt-auto grid grid-cols-2 gap-2 lg:grid-cols-1">
      <button className={choice} onClick={() => onStart('Mình tìm kem dưỡng cho da nhạy cảm dưới 300k.')}>Dưỡng da nhạy cảm <ArrowRight size={15} className="shrink-0"/></button>
      <button className={choice} onClick={() => onStart('Mình tìm kem chống nắng cho da dầu dưới 300k.')}>Chống nắng cho da dầu <ArrowRight size={15} className="shrink-0"/></button>
    </div>
  </aside>
}

export function Benefits({ onAssistant }) {
  const items = [
    [BadgeCheck, 'Hàng chính hãng', 'Nguồn gốc rõ ràng'],
    [Truck, 'Miễn phí vận chuyển', 'Đơn hàng từ ' + money(freeShippingMinimum)],
    [RotateCcw, 'Đổi trả trong 7 ngày', 'Áp dụng cho sản phẩm lỗi'],
    [Sparkles, 'Tư vấn cá nhân hóa', 'Tìm sản phẩm hợp với bạn', onAssistant],
  ]
  return <section className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-4" aria-label="Cam kết của cửa hàng">
    {items.map(([Icon, title, description, action]) => {
      const Item = action ? 'button' : 'div'
      return <Item key={title} onClick={action} className={'flex min-w-0 items-start gap-2 bg-white p-2.5 text-left sm:items-center sm:gap-3 sm:p-4 ' + (action ? 'cursor-pointer hover:bg-mint' : '')}>
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-mint text-brand sm:size-10"><Icon size={18}/></span>
        <div className="min-w-0"><strong className="block text-xs leading-snug sm:text-sm">{title}</strong><small className="mt-0.5 block text-[11px] leading-snug text-muted sm:text-xs">{description}</small></div>
      </Item>
    })}
  </section>
}
const categoryIcons = [Droplets, FlaskConical, Sun, Flower2, Paintbrush, Leaf]

export function Categories({ categories, onBrowse }) {
  const tints = ['bg-sand', 'bg-rose-soft', 'bg-mint', 'bg-sand', 'bg-rose-soft', 'bg-mint']
  return <section className="mt-8 sm:mt-12">
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2"><div><h2 className={sectionTitle}>Mua sắm theo danh mục</h2><p className="mt-1 text-sm text-muted">Tìm đúng sản phẩm cho từng bước làm đẹp.</p></div>
      <button className={textLink} onClick={() => onBrowse('all')}>Xem sản phẩm <ArrowRight size={16}/></button>
    </div>
    <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-6">{categories.map((category, index) => {
      const Icon = categoryIcons[index] || Leaf
      return <button className="grid min-w-0 cursor-pointer overflow-hidden rounded-xl border border-line bg-white text-brand transition-colors hover:border-brand/50 motion-reduce:transition-none" key={category.id} onClick={() => onBrowse(category.id)}>
        <span className={'grid h-20 place-items-center overflow-hidden sm:h-26 ' + (tints[index] || 'bg-mint')}><img className="h-full w-full object-contain p-1.5 mix-blend-multiply" src={category.image} alt="" decoding="async"/></span>
        <span className="flex min-h-11 min-w-0 items-center justify-center gap-1 px-1 text-center text-[11px] font-semibold leading-snug sm:gap-2 sm:text-sm"><Icon className="size-3.5 shrink-0 sm:size-4"/>{category.name}</span>
      </button>
    })}</div>
  </section>
}
