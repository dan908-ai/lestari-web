import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Navbar, Footer, Pill, Eyebrow } from '../components/Site.jsx'
import { I } from '../components/Icons.jsx'
import Intro from '../components/Intro.jsx'
import { LogoSvg } from '../components/LogoSvg.jsx'
import { PricingCards } from './Harga.jsx'

function Hero() {
  const [cat, setCat] = useState('Sisa piring')
  const [saved, setSaved] = useState(false)
  const par = useRef(null)
  const hero = useRef(null)
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    let mx = 0, my = 0, sy = 0, raf = 0
    const apply = () => { raf = 0; if (par.current) par.current.style.transform = `translate3d(${mx * -18}px, ${my * -12 + sy * 0.18}px, 0)` }
    const queue = () => { if (!raf) raf = requestAnimationFrame(apply) }
    const onMove = (e) => {
      const r = hero.current?.getBoundingClientRect(); if (!r) return
      mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5; queue()
    }
    const onScroll = () => { sy = Math.min(window.scrollY, 900); queue() }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) }
  }, [])
  return (
    <header className="hero" ref={hero}>
      <div className="hero-bg">
        <div className="hero-par" ref={par}><img src="/img/hero.webp" alt="Petugas Lestari berjabat tangan dengan pemilik dapur" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 30%' }} /></div>
        <div className="hero-light" />
        <div className="hero-motes" aria-hidden="true">
          {[8, 18, 27, 41, 55, 63, 72, 84, 93].map((x, k) => <i key={k} style={{ left: `${x}%`, animationDuration: `${9 + (k % 4) * 3}s`, animationDelay: `${k * 1.3}s`, width: 4 + (k % 3) * 2, height: 4 + (k % 3) * 2 }} />)}
        </div>
      </div>
      <Navbar />
      <div className="hero-content container">
        <span className="hero-tag"><I.leaf s={14} /> Layanan B2B untuk dapur bisnis · Surabaya</span>
        <h1 className="h-hero">Sisa dapur jadi <span className="serif">data,</span><br />jelantah jadi <span className="serif">uang.</span></h1>
        <p className="lead">Lestari menjemput sisa makanan dan minyak jelantah dari dapur bisnismu, lalu menunjukkan dari mana pemborosan terbesarnya berasal.</p>
        <div className="ctas">
          <Pill to="/harga#kalkulator">Hitung Penghematan</Pill>
          <Pill to="/daftar/1" kind="white">Jadwalkan Survei</Pill>
        </div>
      </div>
      <div className="hero-stage">
        <div className="container" style={{ position: 'relative', height: 0, maxWidth: 1180 }}>
          <div className="float-card" style={{ left: 10, top: -210, width: 240 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600, fontSize: 14 }}>
              <span className="ic-box" style={{ width: 34, height: 34, borderRadius: 10, background: 'var(--lime-500)' }}><I.drop s={16} /></span> Saldo Jelantah
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, color: 'var(--n700)' }}><span>Grade A · 62 L</span><b style={{ color: 'var(--n900)' }}>Rp249.400</b></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, color: 'var(--n700)' }}><span>Potong tagihan</span><b style={{ color: 'var(--n900)' }}>−70% maks</b></div>
          </div>
          <div className="float-card" style={{ right: 70, top: -230 }}>
            <div className="muted small">Jemput berikutnya</div>
            <div style={{ fontSize: 19, fontWeight: 500, margin: '6px 0' }}>Selasa, 09.00</div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', color: 'var(--green-500)', fontWeight: 600, fontSize: 12.5 }}><I.truck s={15} /> Rute cerdas · 3 stop</div>
          </div>
          <div className="float-card" style={{ right: 10, top: -70, display: 'flex', gap: 12, alignItems: 'center' }}>
            <span style={{ background: 'var(--green-950)', color: 'var(--lime-500)', borderRadius: 10, padding: '8px 10px', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 4 }}><I.arrowDown s={14} /> 21%</span>
            <div><div style={{ fontWeight: 600, fontSize: 14 }}>Sisa piring</div><div className="muted small">sejak porsi diatur</div></div>
          </div>
          <div className="phone">
            <div className="screen">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div><div style={{ fontWeight: 600, fontSize: 14 }}>Kitchen Bin · Dapur 1</div><div className="muted small">RM Padang Jaya</div></div>
                <span className="badge badge-ok"><span className="dot" style={{ width: 6, height: 6 }} /> Online</span>
              </div>
              <div className="scale">
                <div style={{ color: 'var(--green-500)', display: 'grid', placeItems: 'center' }}><I.bowl s={40} /></div>
                <div className="kg">{saved ? '0,0 kg' : '4,2 kg'}</div>
                <div className="muted small">{saved ? 'Tersimpan · siap menimbang' : 'Baru saja ditimbang'}</div>
              </div>
              <div className="muted small" style={{ margin: '16px 0 10px', fontWeight: 500 }}>Pilih sumber limbah</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {['Sisa piring', 'Masakan berlebih', 'Bahan rusak', 'Lainnya'].map((c) => (
                  <button key={c} className={`chip dark${cat === c ? ' on' : ''}`} style={{ border: 'none', background: cat === c ? undefined : 'var(--bg)', padding: '9px 12px' }} onClick={() => { setCat(c); setSaved(false) }}>{c}</button>
                ))}
              </div>
              <button className="btn btn-lime btn-block" style={{ marginTop: 18 }} onClick={() => setSaved(true)}>{saved ? 'Tersimpan ✓' : 'Simpan setoran'}</button>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

function About() {
  return (
    <section className="block" id="tentang" style={{ paddingTop: 300 }}>
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 56 }}>
          <Eyebrow>Tentang Lestari</Eyebrow>
          <div className="muted small" style={{ textAlign: 'right' }}>Rantai pasok sirkular untuk dapur bisnis<br />di Surabaya · 2026</div>
        </div>
        <p className="about-text">
          Lestari <span className="about-ic"><LogoSvg mark variant="light" h={24} /></span> adalah layanan rantai pasok sirkular yang membantu dapur bisnis mengukur, menjemput, dan mengubah sisa dapur menjadi nilai.{' '}
          <span className="fade">Dari sisa piring sampai minyak jelantah, setiap kilogram tercatat dan punya tujuan.</span>
        </p>
        <div className="bento">
          <div className="photo">
            <img src="/img/chef.webp" alt="Dapur restoran" />
            <div className="lbl"><div style={{ fontSize: 32, fontWeight: 500, letterSpacing: '-0.02em' }}>2 aliran</div><div className="muted small">Food waste &amp; minyak jelantah dalam satu jemputan terjadwal.</div></div>
          </div>
          <div className="quote">
            <div className="muted small">Contoh insight Waste Intelligence</div>
            <div style={{ display: 'flex', margin: '16px 0' }}>
              {['#031912', '#a5c162', '#cef17b', '#717171'].map((c, i) => <span key={c} style={{ width: 26, height: 26, borderRadius: '50%', background: c, border: '2px solid #031912', marginLeft: i ? -6 : 0 }} />)}
            </div>
            <p style={{ fontSize: 25, lineHeight: 1.3, fontWeight: 500, letterSpacing: '-0.01em' }}>“Kurangi porsi nasi <span className="serif">Senin–Selasa</span> 10%. Sisa piring di dua hari itu dua kali lipat.”</p>
          </div>
          <div className="stack">
            <div className="dark">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="small" style={{ opacity: .85 }}>Harga acuan jelantah · grade A</span><span className="badge badge-lime">per liter</span></div>
              <div style={{ fontSize: 34, fontWeight: 500, margin: '12px 0 6px' }}>Rp4.300</div>
              <svg viewBox="0 0 400 40" width="100%" height="40"><path d="M0 30 C 40 15, 80 30, 120 25 S 200 10, 240 18 S 320 5, 360 12 S 390 5, 400 4" stroke="#cef17b" strokeWidth="3" fill="none" /></svg>
            </div>
            <div className="lime">
              <div><div style={{ fontSize: 25, fontWeight: 500 }}>Uji coba 30 hari</div><div className="small">Kitchen Bin dipasang tanpa biaya</div></div>
              <Pill to="/daftar/1" kind="dark">Coba</Pill>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Features() {
  const rows = [
    ['13.42', 'Sisa piring', '2,8 kg', 'A'], ['13.10', 'Masakan berlebih', '4,1 kg', 'B'], ['11.55', 'Bahan rusak', '1,2 kg', 'A'],
    ['10.20', 'Sisa piring', '1,9 kg', 'A'], ['09.05', 'Jelantah', '6 L', 'A'],
  ]
  const feats = [
    [I.scale, 'Kitchen Bin yang menimbang sendiri', 'Staf cukup membuang dan memilih kategori. Berat & foto tercatat otomatis.'],
    [I.chart, 'Waste Intelligence harian', 'Tahu sumber limbah terbesar dan dapat rekomendasi porsi & stok.'],
    [I.drop, 'Jelantah jadi saldo', 'Ditimbang, dicek kualitasnya, dan nilainya memotong tagihan.'],
  ]
  return (
    <section className="block" id="fitur" style={{ paddingTop: 40 }}>
      <div className="container features">
        <div>
          <Eyebrow>Fitur Utama</Eyebrow>
          <h2 className="h-section" style={{ marginTop: 18 }}>Dibuat untuk <span className="serif">dapur bisnis</span><br />yang sibuk</h2>
          <div className="feat-list">
            {feats.map(([Ic, t, d]) => (
              <div className="feat-item" key={t}>
                <span className="ic-box"><Ic /></span>
                <div><div style={{ fontWeight: 600, fontSize: 16.5 }}>{t}</div><div className="muted" style={{ fontSize: 14.5, marginTop: 4, maxWidth: 400 }}>{d}</div></div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 28 }}><Pill to="/#cara-kerja" kind="dark">Lihat cara kerja</Pill></div>
        </div>
        <div style={{ position: 'relative', paddingLeft: 60 }}>
          <div className="glow-frame" style={{ borderRadius: 44 }}>
            <div className="inner" style={{ padding: 24, minHeight: 470 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <b style={{ fontWeight: 500, fontSize: 17 }}>Log Kitchen Bin · hari ini</b><span className="badge badge-ok">Live</span>
              </div>
              <div style={{ display: 'grid', gap: 10 }}>
                {rows.map(([t, n, v, g], i) => (
                  <div className="log-row" key={i}><span className="t">{t}</span><span className="n">{n}</span><span className="v">{v}</span><span className={`badge ${g === 'A' ? 'badge-lime' : 'badge-warn'}`}>Grade {g}</span></div>
                ))}
              </div>
            </div>
          </div>
          <div className="card" style={{ position: 'absolute', left: 0, bottom: -10, padding: 18, width: 206, boxShadow: 'var(--shadow-card)' }}>
            <div className="muted small">Sisa piring / minggu</div>
            <div style={{ fontSize: 34, color: 'var(--green-500)', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500 }}><I.arrowDown s={26} /> 21%</div>
            <svg viewBox="0 0 170 30" width="170" height="30"><path d="M0 4 C 30 6, 50 14, 80 14 S 130 18, 170 26" stroke="#084734" strokeWidth="2.5" fill="none" /></svg>
          </div>
        </div>
      </div>
    </section>
  )
}

function Chain() {
  const nodes = [
    { x: 19, y: 60, l: 'Dapurmu', lime: true }, { x: 40, y: 40, l: 'Hub Lestari' }, { x: 68, y: 30, l: 'Mitra biodiesel' }, { x: 74, y: 72, l: 'Peternak pakan ikan' },
  ]
  return (
    <section className="block" id="rantai-pasok" style={{ paddingTop: 60 }}>
      <div className="container">
        <div className="sec-head center">
          <Eyebrow>Rantai Pasok Sirkular</Eyebrow>
          <h2 className="h-section" style={{ maxWidth: 640 }}>Lacak setiap kilogram <span className="serif">sampai ke pengolah</span></h2>
          <p className="muted" style={{ maxWidth: 620, fontSize: 17, marginTop: 8 }}>Dari dapurmu ke hub Lestari, lalu ke mitra biodiesel dan peternak pakan ikan. Semua tercatat di portal.</p>
        </div>
        <div className="chain">
          <svg viewBox="0 0 1232 520" preserveAspectRatio="none">
            <defs><pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.8" fill="#cfcfcf" /></pattern></defs>
            <ellipse cx="616" cy="270" rx="517" ry="156" fill="url(#dots)" />
            <path d="M234 312 C 345 260, 394 218, 493 208 S 739 166, 838 156" stroke="#084734" strokeWidth="2" strokeDasharray="8 7" fill="none" />
            <path d="M493 208 C 641 250, 739 343, 912 374" stroke="#084734" strokeWidth="2" strokeDasharray="8 7" fill="none" />
          </svg>
          {nodes.map((n) => (
            <div key={n.l}>
              <span style={{ position: 'absolute', left: `${n.x}%`, top: `${n.y}%`, width: 16, height: 16, marginLeft: -8, marginTop: -8, borderRadius: '50%', background: n.lime ? 'var(--lime-500)' : 'var(--green-950)', border: '3px solid #fff', boxShadow: '0 0 0 10px rgba(206,241,123,.25)' }} />
              <span className="node-lbl" style={{ left: `${n.x}%`, top: `calc(${n.y}% + 18px)` }}>{n.l}</span>
            </div>
          ))}
          <div className="card" style={{ position: 'absolute', left: 0, top: 30, padding: '22px 24px', width: 268 }}>
            <div className="muted small">Jemput real-time</div>
            <div style={{ fontWeight: 600, fontSize: 16, margin: '6px 0 10px' }}>Driver Andi · 3 stop</div>
            <div style={{ height: 6, background: 'var(--bg)', borderRadius: 9 }}><div style={{ width: '64%', height: '100%', background: 'var(--lime-700)', borderRadius: 9 }} /></div>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--green-500)', marginTop: 10 }}>ETA dapurmu 09.20</div>
          </div>
          <div className="card" style={{ position: 'absolute', right: 0, top: -10, padding: '22px 24px' }}>
            <div className="muted small">Dialihkan dari TPA bulan ini</div>
            <div style={{ fontSize: 62, fontWeight: 500, letterSpacing: '-0.03em', lineHeight: 1.1 }}>386 kg</div>
          </div>
          <div className="card" style={{ position: 'absolute', right: -16, bottom: 0, padding: '22px 24px', width: 258 }}>
            <div style={{ fontWeight: 600, fontSize: 16 }}>Batch UCO-2701-02</div>
            <div className="muted small" style={{ margin: '6px 0 10px' }}>1.240 L · QC lolos · ke mitra biodiesel</div>
            <span className="badge badge-lime">Dikirim 20 Jan</span>
          </div>
        </div>
      </div>
    </section>
  )
}

function Steps() {
  return (
    <section className="block" id="cara-kerja" style={{ paddingTop: 40 }}>
      <div className="container">
        <div className="sec-head">
          <div><Eyebrow>Cara Kerja</Eyebrow><h2 className="h-section" style={{ marginTop: 18 }}>Tiga langkah menuju <span className="serif">dapur<br />hemat</span></h2></div>
          <p className="muted" style={{ maxWidth: 380, fontSize: 15.5 }}>Tidak perlu mengubah cara kerja dapur. Lestari memasang, menjemput, dan menghitung untukmu.</p>
        </div>
        <div className="steps">
          <div>
            <div className="glow-frame">
              <div className="inner" style={{ position: 'relative', overflow: 'hidden' }}>
                <img src="/img/kitchen.webp" alt="Dapur komersial" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <span className="chip" style={{ position: 'absolute', left: 14, bottom: 14, border: 'none', fontWeight: 600, fontSize: 12.5 }}><I.cal s={14} /> Survei Kamis 09.00</span>
              </div>
            </div>
            <h3>01 · Survei &amp; pasang Kitchen Bin</h3>
            <p className="muted" style={{ fontSize: 14, marginTop: 10 }}>Tim Lestari survei dapur 30 menit, lalu memasang timbangan dan jeriken bersegel.</p>
          </div>
          <div>
            <div className="glow-frame">
              <div className="inner" style={{ padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 600 }}><span>Sumber limbah</span><span className="muted small">30 hari</span></div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 130, marginTop: 14 }}>
                  {[['#031912', 100], ['#a5c162', 66], ['#cef17b', 34], ['#717171', 18]].map(([c, h]) => <div key={c} style={{ flex: 1, height: `${h}%`, background: c, borderRadius: 12 }} />)}
                </div>
                <div className="muted small" style={{ marginTop: 10, fontSize: 12 }}>Sisa piring · Masakan berlebih · Bahan rusak · Lainnya</div>
              </div>
            </div>
            <h3>02 · Buang seperti biasa, data tercatat</h3>
            <p className="muted" style={{ fontSize: 14, marginTop: 10 }}>Staf memilih kategori di tablet. Portal menunjukkan sumber limbah terbesar.</p>
          </div>
          <div>
            <div className="glow-frame">
              <div className="inner" style={{ padding: 18 }}>
                <div className="sum-row" style={{ padding: '4px 0' }}><span className="muted">Paket Hemat</span><b>Rp525.000</b></div>
                <div className="sum-row" style={{ padding: '4px 0' }}><span className="muted">Saldo Jelantah (62 L)</span><b style={{ color: 'var(--ok-text)' }}>− Rp249.400</b></div>
                <div style={{ borderTop: '1px solid #ddd', margin: '8px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8 }}>
                  <b>Yang dibayar</b><span style={{ fontSize: 34, color: 'var(--green-500)', fontWeight: 500 }}>Rp275.600</span>
                </div>
                <button className="btn btn-lime btn-block" style={{ height: 40 }}>Bayar via QRIS</button>
              </div>
            </div>
            <h3>03 · Jelantah jadi saldo</h3>
            <p className="muted" style={{ fontSize: 14, marginTop: 10 }}>Jelantah yang lolos QC memotong tagihan hingga 70%. Sisanya dibawa atau dicairkan.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

function Stories() {
  const items = [
    ['/img/testi-1.webp', 'Kalimat testimoni mitra pilot tentang manfaat Waste Intelligence untuk dapurnya.'],
    ['/img/testi-2.webp', 'Kalimat testimoni mitra pilot tentang pengalaman Saldo Jelantah memotong tagihan.'],
  ]
  return (
    <section className="block" style={{ background: '#fff' }}>
      <div className="container">
        <div className="sec-head">
          <div><Eyebrow>Cerita Pilot</Eyebrow><h2 className="h-section" style={{ marginTop: 18 }}>Cerita dari <span className="serif">dapur mitra</span></h2></div>
          <span className="badge badge-warn" style={{ padding: '8px 14px', fontSize: 12.5 }}><I.help s={14} /> Contoh tata letak — diisi testimoni nyata mitra setelah pilot</span>
        </div>
        <div className="testi">
          {items.map(([img, q]) => (
            <div className="card-t" key={img}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="serif" style={{ fontSize: 44, color: 'var(--green-500)', lineHeight: 1 }}>“</div>
                <p style={{ fontSize: 25, lineHeight: 1.35, marginTop: 'auto' }}>“{q}”</p>
                <div style={{ marginTop: 22, fontWeight: 600, fontSize: 14 }}>Nama Mitra</div>
                <div className="muted small">Pemilik resto · Surabaya</div>
              </div>
              <img src={img} alt="Ilustrasi dapur mitra" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

const faqs = [
  ['Apakah sisa makanan harus dipilah per jenis?', 'Tidak. Cukup tiriskan kuah, pisahkan minyak, dan jangan campur plastik.'],
  ['Bagaimana kualitas jelantah dinilai?', 'Petugas mengecek kadar air dan endapan saat serah terima, lalu memberi grade A, B, atau C. Harga acuan per grade dikunci saat setoran diterima.'],
  ['Kalau jadwal jemput terlewat?', 'Jika Lestari gagal menjemput, kredit SLA otomatis masuk ke tagihan berikutnya. Kamu juga bisa skip atau tambah volume paling lambat H-1 pukul 12.00.'],
  ['Apakah Kitchen Bin harus dibeli?', 'Tidak. Kitchen Bin dipinjamkan di paket Hemat dan Grup, dan tetap milik Lestari selama berlangganan.'],
  ['Bagaimana laporan CO₂e dihitung?', 'Kami menghitung estimasi CO₂e dari berat limbah yang dialihkan dari TPA dengan faktor emisi standar. Angka ini estimasi, bukan kredit karbon bersertifikat.'],
]

function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <section className="block" id="faq">
      <div className="container faq">
        <div><Eyebrow>FAQ</Eyebrow><h2 className="h-section" style={{ marginTop: 18 }}>Pertanyaan yang<br /><span className="serif">sering muncul</span></h2></div>
        <div>
          {faqs.map(([q, a], i) => (
            <div key={q} className={`faq-item${open === i ? ' open' : ''}`} onClick={() => setOpen(open === i ? -1 : i)}>
              <div className="faq-q"><span className="num">0{i + 1}</span>{q}<span className="tg">{open === i ? <I.x s={14} /> : <I.plus s={14} />}</span></div>
              {open === i && <div className="faq-a">{a}</div>}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function CtaBanner() {
  return (
    <div className="container">
      <div className="cta-banner">
        <img src="/img/cta-veg.webp" alt="" />
        <div className="in">
          <Eyebrow lime>Mulai Sekarang</Eyebrow>
          <h2 className="h-section" style={{ margin: '18px 0 28px' }}>Survei gratis, uji coba 30 hari,<br /><span className="serif">tanpa komitmen.</span></h2>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Pill to="/daftar/1">Coba 30 Hari</Pill>
            <Pill to="/daftar/1" kind="white">Jadwalkan Survei</Pill>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Landing() {
  return (
    <>
      <Intro />
      <Hero />
      <About />
      <Features />
      <Chain />
      <Steps />
      <Stories />
      <section className="block">
        <div className="container">
          <div className="sec-head center" style={{ marginBottom: 32 }}>
            <Eyebrow>Paket Langganan</Eyebrow>
            <h2 className="h-section">Harga sederhana, <span className="serif">nilai terukur</span></h2>
          </div>
          <PricingCards />
          <div style={{ textAlign: 'center', marginTop: 36 }}><Link to="/harga#kalkulator" className="btn btn-outline">Hitung paket yang cocok <I.arrowR s={14} /></Link></div>
        </div>
      </section>
      <Faq />
      <CtaBanner />
      <Footer />
    </>
  )
}
