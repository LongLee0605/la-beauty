import { useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { field, fieldLabel, formError, iconButton, primaryButton } from '../../shared/ui-styles.js'
import { adminRequest } from './api'
import { Logo } from './ui'

export function Login({ demo, storefrontUrl, onLogin }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const password = new FormData(event.currentTarget).get('password')
    try {
      await adminRequest('/login', { method: 'POST', data: { password } })
      onLogin()
    } catch (failure) { setError(failure.message) }
    finally { setBusy(false) }
  }
  return <main className="grid min-h-dvh content-start lg:grid-cols-2 lg:content-stretch">
    <div className="grid min-w-0 content-between justify-items-start gap-4 bg-linear-to-br from-brand-hover to-brand p-4 text-white sm:p-8 lg:p-12 xl:p-16">
      <Logo/><h1 className="max-w-xl text-2xl leading-tight font-bold tracking-tight sm:text-4xl lg:text-5xl">Quản lý cửa hàng mỹ phẩm</h1>
      <a className="inline-flex min-h-10 items-center gap-2 rounded-md text-sm font-semibold hover:underline focus-visible:outline-white" href={storefrontUrl}><ArrowLeft size={16}/>Về cửa hàng</a>
    </div>
    <div className="grid min-w-0 place-items-center px-3 py-6 sm:p-8"><form className="grid w-full max-w-md gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-7" onSubmit={submit}>
      <h2 className="text-xl font-bold sm:text-2xl">Đăng nhập quản trị</h2><p className="text-sm text-muted">Nhập mật khẩu để quản lý sản phẩm và đơn hàng.</p>
      <div className="grid gap-1.5">
        <label className={fieldLabel} htmlFor="admin-password">Mật khẩu</label>
        <div className="relative"><input className={field + ' pr-12'} id="admin-password" name="password" required type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="Nhập mật khẩu quản trị"/><button className={iconButton + ' absolute top-0 right-0'} type="button" aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setShow(!show)}>{show ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div>
      </div>
      {demo && <p className="rounded-lg bg-mint p-2.5 text-sm text-brand">Mật khẩu demo <code className="ml-1 font-semibold">labeauty-demo</code></p>}
      {error && <p role="alert" className={formError}>{error}</p>}
      <button className={primaryButton} disabled={busy}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}<ArrowRight size={17}/></button>
    </form></div>
  </main>
}
