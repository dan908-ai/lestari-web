import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Logo } from '../components/Site.jsx'
import { I } from '../components/Icons.jsx'
import { useAuth, useDocTitle } from '../lib/hooks.jsx'

const DEMO = { email: 'demo@lestari.id', password: 'LestariDemo2026' }

export default function Masuk() {
  useDocTitle('Masuk ke Portal Mitra')
  const nav = useNavigate()
  const loc = useLocation()
  const { user, login } = useAuth()
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const to = loc.state?.from?.startsWith('/portal') ? loc.state.from : '/portal'

  useEffect(() => { if (user) nav(to, { replace: true }) }, [user, nav, to])

  const doLogin = async (em, p) => {
    setErr(''); setBusy(true)
    try { await login(em, p) } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  const submit = (e) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Masukkan email kerja yang valid.')
    if (!pw) return setErr('Masukkan kata sandi.')
    doLogin(email.trim(), pw)
  }

  return (
    <div className="auth">
      <div className="panel">
        <img className="bg" src="/img/hero-960.webp" alt="" style={{ objectPosition: '80% center' }} />
        <div style={{ position: 'absolute', top: 36, left: 40 }}><Logo variant="white" h={38} /></div>
        <div className="glass">
          <p style={{ fontSize: 26, lineHeight: 1.3, fontWeight: 500 }}>Pantau setiap kilogram sisa dapur, jadwal jemput, dan <span className="serif">saldo jelantah</span> dalam satu tempat.</p>
          <p style={{ fontSize: 12.5, marginTop: 12, opacity: .85 }}>Portal Mitra Lestari</p>
        </div>
      </div>
      <main id="main" className="form-side">
        <Link to="/" aria-label="Kembali ke beranda Lestari"><Logo h={40} /></Link>
        <form onSubmit={submit} noValidate>
          <h1 style={{ fontSize: 'clamp(32px, 4vw, 44px)' }}>Masuk ke <span className="serif">Portal Mitra</span></h1>
          <p className="muted" style={{ fontSize: 16 }}>Pantau jadwal jemput, saldo jelantah, dan laporan dapurmu.</p>
          <div className="field">
            <label htmlFor="email">Email kerja</label>
            <div className="input"><input id="email" type="email" autoComplete="username" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@usahamu.id" required /></div>
          </div>
          <div className="field">
            <label htmlFor="pw">Kata sandi</label>
            <div className="input">
              <input id="pw" type={show ? 'text' : 'password'} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
              <button type="button" className="input-btn" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Sembunyikan' : 'Tampilkan'}</button>
            </div>
            <span className="hint">Lupa kata sandi? Hubungi <a href="mailto:halo@lestari.id" style={{ color: 'var(--green-500)', fontWeight: 600 }}>halo@lestari.id</a> dari email terdaftar.</span>
          </div>
          {err && <div className="form-error" role="alert"><I.help s={16} /> {err}</div>}
          <button className="btn btn-green btn-block" style={{ height: 54 }} disabled={busy}>{busy ? <span className="spinner sm" /> : 'Masuk'}</button>
          <div className="divider">atau</div>
          <button type="button" className="btn btn-outline btn-block" style={{ height: 54 }} disabled={busy} onClick={() => doLogin(DEMO.email, DEMO.password)}>Coba akun demo</button>
          <p className="muted" style={{ fontSize: 14 }}>Belum berlangganan? <Link to="/harga" style={{ color: 'var(--green-500)', fontWeight: 700 }}>Lihat paket</Link> atau <Link to="/daftar/1" style={{ color: 'var(--green-500)', fontWeight: 700 }}>jadwalkan survei gratis</Link>.</p>
          <p className="hint">Akun demo berisi data contoh 90 hari dan disetel ulang berkala.</p>
        </form>
      </main>
    </div>
  )
}
