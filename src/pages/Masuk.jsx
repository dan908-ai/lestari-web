import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Logo } from '../components/Site.jsx'

export default function Masuk() {
  const nav = useNavigate()
  const [email, setEmail] = useState('owner@rmpadangjaya.id')
  const [pw, setPw] = useState('lestari2026')
  const [otp, setOtp] = useState(false)
  const [err, setErr] = useState('')
  const submit = (e) => {
    e.preventDefault()
    if (!email.includes('@')) return setErr('Masukkan email kerja yang valid.')
    if (!otp && pw.length < 4) return setErr('Kata sandi minimal 4 karakter.')
    nav('/portal')
  }
  return (
    <div className="auth">
      <div className="panel">
        <img className="bg" src="/img/hero-1440.webp" alt="Petugas Lestari" style={{ objectPosition: "80% center" }} />
        <div style={{ position: 'absolute', top: 36, left: 40 }}><Logo variant="white" h={38} /></div>
        <div className="glass">
          <p style={{ fontSize: 28, lineHeight: 1.3, fontWeight: 500 }}>“Sekarang kami tahu sisa terbesar berasal dari <span className="serif">porsi nasi.</span>”</p>
          <p style={{ fontSize: 12.5, marginTop: 12, opacity: .85 }}>Contoh insight Waste Intelligence (ilustrasi)</p>
        </div>
      </div>
      <div className="form-side">
        <Link to="/"><Logo h={40} /></Link>
        <form onSubmit={submit}>
          <h1 style={{ fontSize: 44 }}>Masuk ke <span className="serif">Portal Mitra</span></h1>
          <p className="muted" style={{ fontSize: 16 }}>Pantau jadwal jemput, saldo jelantah, dan laporan dapurmu.</p>
          <div className="field"><label>Email kerja</label><div className="input"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div></div>
          {!otp ? (
            <div className="field"><label>Kata sandi</label><div className="input"><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></div><a className="hint" href="#" onClick={(e) => { e.preventDefault(); setErr('Tautan reset dikirim ke email (demo).') }}>Lupa kata sandi?</a></div>
          ) : (
            <div className="field"><label>Nomor WhatsApp</label><div className="input"><span className="pre">+62</span><input defaultValue="812 3456 7890" /></div><span className="hint">Demo: kode OTP tidak benar-benar dikirim.</span></div>
          )}
          {err && <div className="small" style={{ color: err.includes('demo') ? 'var(--green-500)' : 'var(--err-text)' }}>{err}</div>}
          <button className="btn btn-green btn-block" style={{ height: 54 }}>{otp ? 'Kirim OTP & Masuk' : 'Masuk'}</button>
          <div className="divider">atau</div>
          <button type="button" className="btn btn-outline btn-block" style={{ height: 54 }} onClick={() => { setOtp(!otp); setErr('') }}>{otp ? 'Masuk dengan kata sandi' : 'Masuk dengan OTP WhatsApp'}</button>
          <p className="muted" style={{ fontSize: 14 }}>Belum berlangganan? <Link to="/harga" style={{ color: 'var(--green-500)', fontWeight: 700 }}>Lihat paket</Link></p>
          <p className="hint">Ini prototipe: akun demo sudah terisi, tekan Masuk untuk membuka portal.</p>
        </form>
      </div>
    </div>
  )
}
