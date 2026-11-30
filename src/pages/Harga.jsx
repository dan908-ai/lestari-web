import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Navbar, Footer, Eyebrow } from '../components/Site.jsx'
import { I } from '../components/Icons.jsx'
import { plans, estimate, rupiah, useOrder, OIL_PRICE } from '../store.jsx'

export function PricingCards({ yearly: yProp, showToggle = true }) {
  const [yearly, setYearly] = useState(!!yProp)
  const { set } = useOrder()
  const nav = useNavigate()
  const choose = (id) => { set({ planId: id }); nav('/daftar/1') }
  const fmt = (p) => {
    if (!yearly) return p.short
    const v = (p.price * 10) / 1e6
    return `Rp${v.toLocaleString('id-ID', { maximumFractionDigits: 2 })} jt${p.from ? '+' : ''}`
  }
  return (
    <>
      {showToggle && (
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 48 }}>
          <div className="seg">
            <button className={!yearly ? 'on' : ''} onClick={() => setYearly(false)}>Bulanan</button>
            <button className={yearly ? 'on' : ''} onClick={() => setYearly(true)}>Tahunan <span className="badge badge-lime" style={{ fontSize: 10.5 }}>Gratis 2 bulan</span></button>
          </div>
        </div>
      )}
      <div className="pricing">
        {plans.map((p) => (
          <div key={p.id} className={`price-card${p.rec ? ' rec' : ''}`}>
            {p.rec && <span className="badge badge-lime" style={{ marginBottom: 14 }}>Direkomendasikan</span>}
            <h3>{p.name}</h3>
            <p className="muted" style={{ fontSize: 14, marginTop: 14, minHeight: 42 }}>{p.desc}</p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '22px 0' }}>
              <span className="amt">{fmt(p)}</span><span className="muted small">/outlet/{yearly ? 'tahun' : 'bulan'}</span>
            </div>
            <button className={`btn btn-block ${p.rec ? 'btn-lime' : 'btn-green'}`} style={{ height: 56 }} onClick={() => choose(p.id)}>Pilih Paket</button>
            <div style={{ borderTop: '1px solid var(--n200)', margin: '20px 0 22px' }} />
            <ul>{p.feats.map((f) => <li key={f}><I.check s={14} /> {f}</li>)}</ul>
          </div>
        ))}
      </div>
    </>
  )
}

const jenisList = ['Restoran', 'Katering', 'Dapur SPPG', 'Hotel']
const num = (s) => Number(String(s).replace(/\D/g, '')) || 0
const fmtNum = (n) => (n ? n.toLocaleString('id-ID') : '')

export function Calculator() {
  const [jenis, setJenis] = useState('Restoran')
  const [outlet, setOutlet] = useState('1')
  const [belanja, setBelanja] = useState('30.000.000')
  const [liter, setLiter] = useState('15')
  const [kg, setKg] = useState('12')
  const [res, setRes] = useState(null)
  const [sent, setSent] = useState(false)
  const { set } = useOrder()
  const nav = useNavigate()

  const run = (e) => {
    e?.preventDefault()
    const n = Math.max(1, num(outlet))
    setRes({ ...estimate({ belanja: num(belanja), liter: Number(liter) || 0, kgDay: Number(kg) || 0, jenis }), n })
    setSent(false)
  }
  useEffect(() => { run() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="calc" id="kalkulator">
      <form className="form" onSubmit={run}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.06em', color: 'var(--green-500)' }}>KALKULATOR HEMAT</div>
        <h2 style={{ fontSize: 30, marginTop: 10 }}>Hitung potensi <span className="serif">penghematan</span> dapurmu</h2>
        <p className="muted" style={{ fontSize: 14, marginTop: 8 }}>Butuh 1 menit. Hasilnya estimasi, bukan janji.</p>
        <div className="field" style={{ marginTop: 28 }}>
          <label>Jenis usaha</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {jenisList.map((j) => <button type="button" key={j} className={`chip${jenis === j ? ' on' : ''}`} onClick={() => setJenis(j)}>{j}</button>)}
          </div>
        </div>
        <div className="grid2" style={{ marginTop: 22 }}>
          <div className="field"><label>Jumlah outlet</label><div className="input"><input inputMode="numeric" value={outlet} onChange={(e) => setOutlet(e.target.value.replace(/\D/g, ''))} /></div></div>
          <div className="field"><label>Belanja bahan baku / bulan</label><div className="input"><span className="pre">Rp</span><input inputMode="numeric" value={belanja} onChange={(e) => setBelanja(fmtNum(num(e.target.value)))} /></div></div>
          <div className="field"><label>Jelantah / minggu</label><div className="input"><span className="pre">L</span><input inputMode="decimal" value={liter} onChange={(e) => setLiter(e.target.value.replace(/[^\d.]/g, ''))} /></div></div>
          <div className="field"><label>Sisa makanan / hari (opsional)</label><div className="input"><span className="pre">kg</span><input inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value.replace(/[^\d.]/g, ''))} /></div><span className="hint">Kosongkan jika tidak tahu</span></div>
        </div>
        <button className="btn btn-green btn-block" style={{ marginTop: 28, height: 56 }}>Hitung Estimasi</button>
      </form>

      <div className="result">
        {res && (
          <>
            <span className="badge badge-lime">Paket yang cocok: {res.plan.name}</span>
            <h3 style={{ fontSize: 28, fontWeight: 500, margin: '16px 0 10px' }}>Estimasi untuk {res.n} {jenis.toLowerCase()}</h3>
            <div className="res-box">
              <div style={{ fontSize: 14 }}>Saldo jelantah / bulan</div>
              <div className="big">± {rupiah(res.saldo)}</div>
              <div style={{ fontSize: 12 }}>{liter || 0} L × 4,3 minggu × {rupiah(OIL_PRICE)}/L (grade A, contoh)</div>
            </div>
            <div className="res-box">
              <div style={{ fontSize: 14 }}>Tagihan bersih paket {res.plan.name}</div>
              <div className="big white">± {rupiah(res.tagihan)}</div>
              <div style={{ fontSize: 12 }}>{rupiah(res.plan.price)} − saldo jelantah{res.capped ? ' (dipotong maks 70%)' : ''}</div>
            </div>
            <div className="res-box">
              <div style={{ fontSize: 14 }}>Potensi hemat bahan baku</div>
              <div className="big">{num(belanja) ? `Rp${Math.round(res.hematLo / 1000).toLocaleString('id-ID')} rb – Rp${Math.round(res.hematHi / 1000).toLocaleString('id-ID')} rb` : '—'}</div>
              <div style={{ fontSize: 12 }}>1–3% dari belanja {rupiah(num(belanja))}/bulan (estimasi)</div>
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap' }}>
              <button className="btn btn-lime" style={{ flex: 1, height: 54 }} onClick={() => { set({ planId: res.plan.id, liter: Number(liter) || 0 }); nav('/daftar/1') }}>Pilih Paket {res.plan.name}</button>
              <a className="btn btn-outline-lime" style={{ flex: 1, height: 54 }} target="_blank" rel="noreferrer" onClick={() => setSent(true)}
                href={`https://wa.me/?text=${encodeURIComponent(`Estimasi Lestari (${jenis}): paket ${res.plan.name}, saldo jelantah ± ${rupiah(res.saldo)}/bln, tagihan bersih ± ${rupiah(res.tagihan)}/bln.`)}`}>
                {sent ? 'Terkirim ✓' : 'Kirim ke WhatsApp'}
              </a>
            </div>
            <p style={{ fontSize: 12, marginTop: 18, opacity: .85 }}>Estimasi berdasarkan data yang kamu isi dan harga acuan contoh. Angka hemat bahan baku adalah rentang konservatif, bukan janji.</p>
          </>
        )}
      </div>
    </div>
  )
}

export default function Harga() {
  const loc = useLocation()
  useEffect(() => {
    if (loc.hash) setTimeout(() => document.querySelector(loc.hash)?.scrollIntoView({ behavior: 'smooth' }), 80)
    else window.scrollTo(0, 0)
  }, [loc])
  return (
    <>
      <div className="price-hero">
        <img src="/img/hero-1440.webp" alt="" />
        <Navbar />
        <div className="in container">
          <Eyebrow lime>Harga</Eyebrow>
          <h1 className="h-section">Harga sederhana, <span className="serif">nilai yang terukur</span></h1>
          <p style={{ maxWidth: 720, fontSize: 17, opacity: .92 }}>Harga perkenalan untuk pilot Surabaya. Semua paket termasuk Saldo Jelantah yang memotong tagihan.</p>
        </div>
      </div>
      <div className="container" style={{ marginTop: -150, position: 'relative', zIndex: 3 }}>
        <PricingCards />
      </div>
      <section className="block" style={{ paddingTop: 70, paddingBottom: 40 }}>
        <div className="container"><Calculator /></div>
      </section>
      <section style={{ paddingBottom: 40 }}>
        <div className="container calc">
          <div className="form">
            <h2 style={{ fontSize: 28 }}>Add-on</h2>
            <div style={{ marginTop: 16 }}>
              {[['Kelebihan volume (> 20% kapasitas)', 'per kg'], ['Jemput tambahan / event', 'per kunjungan'], ['Sertifikat QC jelantah', 'per batch'], ['Kitchen Bin tambahan', 'per unit / bulan'], ['Pelatihan staf dapur', 'per sesi']].map(([a, b]) => (
                <div className="addon" key={a}><span>{a}</span><b>{b}</b></div>
              ))}
            </div>
          </div>
          <div className="result">
            <h2 style={{ fontSize: 28 }}>Cara kerja <span className="serif">Saldo Jelantah</span></h2>
            <p style={{ fontSize: 16, marginTop: 16, lineHeight: 1.6, opacity: .92 }}>Setiap liter jelantah yang lolos QC dihargai sesuai harga acuan per grade (bertanggal). Nilainya otomatis memotong tagihan hingga 70%. Sisanya dibawa ke bulan berikutnya atau dicairkan.</p>
            <div className="res-box" style={{ display: 'inline-block', marginTop: 22, color: 'var(--lime-500)', fontWeight: 600 }}>Tagihan − Saldo Jelantah = Yang dibayar</div>
          </div>
        </div>
      </section>
      <Footer />
    </>
  )
}
