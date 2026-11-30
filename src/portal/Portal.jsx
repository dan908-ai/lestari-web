import { useMemo, useState } from 'react'
import { NavLink, Outlet, useNavigate, Link, useSearchParams, useOutletContext } from 'react-router-dom'
import { Logo, Toast } from '../components/Site.jsx'
import { I } from '../components/Icons.jsx'
import { useOrder, rupiah } from '../store.jsx'

const menu = [
  ['Beranda', '/portal', I.home, true],
  ['Waste Intelligence', '/portal/waste', I.chart],
  ['Jadwal Jemput', '/portal/jadwal', I.cal],
  ['Jelantah', '/portal/jelantah', I.drop],
  ['Laporan', '/portal/laporan', I.file],
  ['Tagihan & Paket', '/portal/tagihan', I.receipt],
  ['Outlet & Perangkat', '/portal/outlet', I.store],
  ['Tim & Akses', '/portal/tim', I.users],
]

export function PortalLayout() {
  const { order } = useOrder()
  const nav = useNavigate()
  const [toast, setToast] = useState('')
  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 2600) }
  return (
    <div className="portal">
      <aside className="side">
        <Link to="/"><Logo h={38} /></Link>
        <div className="menu-lbl">MENU</div>
        <nav>
          {menu.map(([l, to, Ic, end]) => <NavLink key={to} to={to} end={end}><Ic /> <span>{l}</span></NavLink>)}
        </nav>
        <div style={{ marginTop: 'auto' }} className="help">
          <nav><a href="mailto:halo@lestari.id"><I.help /> Bantuan</a><a href="#" onClick={(e) => { e.preventDefault(); nav('/masuk') }}><I.logout /> Keluar</a></nav>
          <div className="acct"><span className="avatar">{order.usaha.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span><div><div style={{ fontWeight: 600, fontSize: 13.5 }}>{order.usaha}</div><div className="muted" style={{ fontSize: 11.5 }}>Owner · Paket Hemat</div></div></div>
        </div>
      </aside>
      <div>
        <div className="topbar">
          <button className="sel"><I.store s={16} /> Semua outlet (1) <I.chevD s={14} /></button>
          <button className="sel"><I.cal s={16} /> Januari 2027 <I.chevD s={14} /></button>
          <label className="search"><I.search /><input placeholder="Cari invoice, jemputan…" /></label>
          <button className="icon-btn" aria-label="Notifikasi" onClick={() => flash('Tidak ada notifikasi baru')}><I.bell /></button>
        </div>
        <main className="pmain"><Outlet context={{ flash }} /></main>
      </div>
      <Toast msg={toast} />
    </div>
  )
}

/* ---------------- D01 Beranda ---------------- */
export function Beranda() {
  const { order } = useOrder()
  const [showOnb, setShowOnb] = useState(true)
  const nav = useNavigate()
  const weeks = [[48, 30, 12, 6], [44, 32, 10, 6], [41, 27, 10, 6], [38, 24, 10, 6]]
  const first = order.pic.split(' ')[0]
  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="greet">
        <img src="/img/hero-1440.webp" alt="" />
        <div><div style={{ fontSize: 26, fontWeight: 500 }}>Selamat pagi, <span className="serif">{first}</span></div><div className="small" style={{ opacity: .9 }}>Ringkasan Januari 2027 · {order.usaha} · Paket Hemat</div></div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn" style={{ background: '#fff', color: 'var(--green-950)', height: 42 }} onClick={() => nav('/portal/laporan')}>Unduh laporan</button>
          <button className="btn btn-lime" style={{ height: 42 }} onClick={() => nav('/portal/jadwal')}>Atur jadwal</button>
        </div>
      </div>
      {showOnb && (
        <div className="onboard">
          <div><div style={{ fontWeight: 600 }}>Mulai dengan Lestari · 3 dari 4 selesai</div><div className="bar"><i /></div></div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {['Survei dapur', 'Kitchen Bin terpasang', 'Jemput pertama'].map((c) => <span key={c} className="ochip"><I.check s={13} /> {c}</span>)}
            <button className="ochip" style={{ background: 'var(--green-500)', color: '#fff', border: 'none' }} onClick={() => nav('/portal/tim')}><I.plus s={13} /> Undang tim</button>
            <button style={{ background: 'none', border: 'none', marginLeft: 6 }} onClick={() => setShowOnb(false)} aria-label="Tutup"><I.x /></button>
          </div>
        </div>
      )}
      <div className="kpis">
        <div className="kpi"><div className="muted small">Food waste bulan ini</div><div className="v">386 kg</div><div className="s"><I.arrowDown s={11} /> 6% dari Desember</div></div>
        <div className="kpi"><div className="muted small">Jelantah dijemput</div><div className="v">62 L</div><div className="s">90% grade A</div></div>
        <div className="kpi"><div className="muted small">Saldo jelantah</div><div className="v">Rp249.400</div><div className="s">Memotong tagihan Februari</div></div>
        <div className="kpi"><div className="muted small">Tagihan bersih</div><div className="v">Rp275.600</div><div className="muted" style={{ fontSize: 12 }}>Rp525.000 − saldo</div></div>
      </div>
      <div className="p-grid" style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 20 }}>
        <div className="pcard">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div><h3>Sumber limbah per minggu</h3><div className="muted small">Dicatat dari Kitchen Bin · kg</div></div>
            <Link to="/portal/waste" style={{ fontWeight: 700, fontSize: 13, color: 'var(--green-500)', display: 'flex', gap: 6, alignItems: 'center' }}>Buka Waste Intelligence <I.arrowR s={14} /></Link>
          </div>
          <StackBars data={weeks} labels={['Mg 1', 'Mg 2', 'Mg 3', 'Mg 4']} max={100} height={190} barW={56} />
          <Legend />
          <div style={{ background: 'var(--green-50)', borderRadius: 12, padding: '12px 16px', display: 'flex', gap: 10, fontSize: 13.5, marginTop: 14 }}><I.sparkle /> Sisa piring turun 21% sejak porsi nasi Senin–Selasa dikurangi (rekomendasi minggu ke-2).</div>
        </div>
        <div style={{ display: 'grid', gap: 20, alignContent: 'start' }}>
          <div className="pcard" style={{ background: 'var(--green-500)', color: '#fff' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--lime-500)', fontWeight: 600, fontSize: 13.5 }}><I.truck /> Jemput berikutnya</div>
            <div style={{ fontSize: 28, fontWeight: 500, margin: '10px 0' }}>Selasa, 19 Januari</div>
            <div className="small" style={{ opacity: .9 }}>09.00–11.00 · food waste + jelantah · driver: Andi</div>
            <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
              <button className="btn btn-outline-lime btn-sm" style={{ flex: 1, height: 42 }} onClick={() => nav('/portal/jadwal?skip=1')}>Skip</button>
              <button className="btn btn-lime btn-sm" style={{ flex: 1, height: 42 }} onClick={() => nav('/portal/jadwal')}>Tambah volume</button>
            </div>
            <div style={{ fontSize: 11.5, marginTop: 14, opacity: .8 }}>Bisa diubah s.d. Senin 18 Jan, 12.00</div>
          </div>
          <div className="pcard">
            <h3 style={{ marginBottom: 12 }}>Dampak bulan ini</h3>
            {[[I.scale, 'Dialihkan dari TPA', '386 kg'], [I.drop, 'Jelantah ke biodiesel', '62 L'], [I.leaf, 'Estimasi CO₂e dicegah', '± 0,7 ton']].map(([Ic, l, v]) => (
              <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', fontSize: 14 }}><span style={{ color: 'var(--green-500)' }}><Ic s={16} /></span>{l}<b style={{ marginLeft: 'auto' }}>{v}</b></div>
            ))}
            <div className="muted" style={{ fontSize: 11.5, marginTop: 6 }}>Estimasi, bukan kredit karbon bersertifikat.</div>
          </div>
        </div>
      </div>
    </div>
  )
}

const COLS = ['#063527', '#a5c162', '#cef17b', '#717171']
const Legend = () => (
  <div style={{ display: 'flex', gap: 18, fontSize: 12, color: 'var(--n700)', marginTop: 12, flexWrap: 'wrap' }}>
    {['Sisa piring', 'Masakan berlebih', 'Bahan rusak', 'Lainnya'].map((l, i) => <span key={l} style={{ display: 'flex', gap: 6, alignItems: 'center' }}><span className="dot" style={{ color: COLS[i] }} /> {l}</span>)}
  </div>
)

function StackBars({ data, labels, max, height = 180, barW = 40, gap }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', gap: gap ?? 8, height, marginTop: 20, marginBottom: labels ? 30 : 0, borderBottom: '1px solid #e5e5e5', position: 'relative' }}>
      {[0.25, 0.5, 0.75].map((f) => <div key={f} style={{ position: 'absolute', left: 0, right: 0, bottom: `${f * 100}%`, borderTop: '1px solid #f0f0f0' }} />)}
      {data.map((d, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', position: 'relative', flex: barW ? 'none' : 1 }} title={`${labels?.[i] ?? ''}: ${d.reduce((a, b) => a + b, 0)} kg`}>
          <div style={{ width: barW || '100%', display: 'flex', flexDirection: 'column-reverse', height: `${(d.reduce((a, b) => a + b, 0) / max) * 100}%`, borderRadius: 6, overflow: 'hidden' }}>
            {d.map((v, j) => <div key={j} style={{ height: `${(v / d.reduce((a, b) => a + b, 0)) * 100}%`, background: COLS[j], borderTop: j ? '1.5px solid #fff' : 'none' }} />)}
          </div>
          {labels && <div style={{ position: 'absolute', bottom: -22, fontSize: 11.5, color: 'var(--n700)', whiteSpace: 'nowrap' }}>{labels[i]}</div>}
        </div>
      ))}
    </div>
  )
}

/* ---------------- D02 Waste Intelligence ---------------- */
function seeded(n) { let s = n; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280 } }

export function Waste() {
  const [range, setRange] = useState('30 hari')
  const days = range === '7 hari' ? 7 : range === '30 hari' ? 30 : 90
  const data = useMemo(() => {
    const r = seeded(days)
    return Array.from({ length: Math.min(days, 45) }).map(() => [7 + r() * 5, 3 + r() * 3, 1 + r() * 2, 0.6 + r() * 0.6])
  }, [days])
  const comp = [['Sisa piring', 46, 178], ['Masakan berlebih', 31, 120], ['Bahan rusak', 15, 58], ['Lainnya', 8, 30]]
  const recs = [
    ['Kurangi porsi nasi Senin–Selasa 10%', 'Sisa piring 2× lebih tinggi di dua hari itu.', 'Potensi hemat ± Rp320 rb/bln'],
    ['Masak rendang batch kedua setelah 13.00', 'Masakan berlebih menumpuk di akhir hari.', 'Potensi hemat ± Rp210 rb/bln'],
    ['Cek suhu chiller sayur', 'Bahan rusak naik 2 minggu berturut-turut.', 'Perlu dicek tim dapur'],
  ]
  const days7 = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
  const hours = ['07', '09', '11', '13', '15', '17', '19', '21']
  const heat = (d, h) => {
    const peak = (h === 3 ? 0.75 : 0) + (h === 6 ? 0.6 : 0) + (d < 2 ? 0.25 : 0)
    return Math.min(1, 0.15 + peak + ((d * 7 + h * 3) % 5) / 25)
  }
  return (
    <>
      <div className="phead">
        <div><div className="ptitle">Waste <span className="serif">Intelligence</span></div><div className="muted small">Dari mana sisa dapurmu berasal, dan apa yang bisa dihemat.</div></div>
        <div style={{ display: 'flex', gap: 8 }}>{['7 hari', '30 hari', '3 bulan'].map((r) => <button key={r} className={`chip${range === r ? ' on' : ''}`} onClick={() => setRange(r)}>{r}</button>)}</div>
      </div>
      <div className="p-grid" style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 20 }}>
        <div className="pcard">
          <h3>Food waste harian per kategori · {range}</h3>
          <StackBars data={data} max={24} height={180} barW={0} gap={4} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--n700)', marginTop: 8 }}><span>Awal periode</span><span>Tengah</span><span>Hari ini</span></div>
        </div>
        <div className="pcard">
          <h3 style={{ marginBottom: 16 }}>Komposisi bulan ini</h3>
          {comp.map(([l, p, kg], i) => (
            <div key={l} style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}><b style={{ fontWeight: 600 }}>{l}</b><span className="muted small">{p}% · {kg} kg</span></div>
              <div style={{ height: 8, borderRadius: 9, background: '#f1f1f1', marginTop: 6 }}><div style={{ width: `${p * 2}%`, maxWidth: '100%', height: '100%', borderRadius: 9, background: COLS[i] }} /></div>
            </div>
          ))}
          <div style={{ color: 'var(--green-500)', fontSize: 13.5, marginTop: 8 }}>Nilai terbuang (dari harga bahan yang kamu isi): ± Rp4,1 jt</div>
        </div>
      </div>
      <div className="p-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 20, marginTop: 20 }}>
        <div className="pcard">
          <h3 style={{ marginBottom: 14 }}>Kapan paling banyak terbuang</h3>
          <div style={{ display: 'grid', gridTemplateColumns: `36px repeat(${hours.length}, 1fr)`, gap: 4, fontSize: 10.5, color: 'var(--n700)', alignItems: 'center' }}>
            <span />{hours.map((h) => <span key={h} style={{ textAlign: 'center' }}>{h}</span>)}
            {days7.map((d, di) => [<span key={d}>{d}</span>, ...hours.map((h, hi) => <span key={d + h} title={`${d} ${h}.00`} style={{ height: 22, borderRadius: 5, background: `rgba(8,71,52,${heat(di, hi)})` }} />)])}
          </div>
          <p className="muted small" style={{ marginTop: 14 }}>Puncak: setelah makan siang (13.00) dan makan malam (19.00), terutama Senin–Selasa.</p>
        </div>
        <div className="pcard">
          <h3 style={{ marginBottom: 14 }}>Rekomendasi minggu ini</h3>
          <div style={{ display: 'grid', gap: 12 }}>
            {recs.map(([t, d, s]) => (
              <div key={t} style={{ display: 'flex', gap: 14, background: 'var(--bg)', borderRadius: 14, padding: 16 }}>
                <span className="ic-box" style={{ width: 30, height: 30, borderRadius: 8, background: 'var(--lime-500)', color: 'var(--green-950)' }}><I.sparkle s={15} /></span>
                <div><div style={{ fontWeight: 600, fontSize: 14 }}>{t}</div><div className="muted small">{d}</div><div style={{ fontWeight: 700, fontSize: 12, color: 'var(--green-500)', marginTop: 4 }}>{s}</div></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

/* ---------------- D03 Jadwal + D03b skip modal ---------------- */
const initialPickups = [
  { d: 19, label: 'Selasa, 19 Jan', meta: '09.00–11.00 · FW + jelantah' },
  { d: 22, label: 'Jumat, 22 Jan', meta: '09.00–11.00 · food waste' },
  { d: 26, label: 'Selasa, 26 Jan', meta: '09.00–11.00 · FW + jelantah' },
]

export function Jadwal() {
  const { flash } = useOutletContext()
  const [params, setParams] = useSearchParams()
  const [skipped, setSkipped] = useState([])
  const [extra, setExtra] = useState({})
  const [modal, setModal] = useState(params.get('skip') ? 19 : null)
  const [reason, setReason] = useState('Tutup sementara')
  const status = { 1: 'done', 5: 'done', 8: 'miss', 12: 'done', 15: 'done' }
  const sched = [19, 22, 26, 29]
  const closeModal = () => { setModal(null); if (params.get('skip')) setParams({}) }
  const confirmSkip = () => { setSkipped([...skipped, modal]); flash(`Jemput ${modal} Januari dilewati`); closeModal() }
  const next = initialPickups.find((p) => p.d === modal)
  return (
    <>
      <div className="phead">
        <div><div className="ptitle">Jadwal <span className="serif">jemput</span></div><div className="muted small">Selasa &amp; Jumat · 09.00–11.00 · ubah atau lewati paling lambat H-1 pukul 12.00</div></div>
        <button className="btn btn-outline" onClick={() => flash('Permintaan jemput tambahan terkirim')}>Jemput tambahan</button>
      </div>
      <div className="p-grid" style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 20, alignItems: 'start' }}>
        <div className="pcard">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3>Januari 2027</h3>
            <div style={{ display: 'flex', gap: 14, fontSize: 12, color: 'var(--n700)' }}>
              <span style={{ display: 'flex', gap: 5, alignItems: 'center' }}><span className="dot" style={{ color: 'var(--green-500)' }} /> Terjadwal</span>
              <span style={{ display: 'flex', gap: 5, alignItems: 'center' }}><span className="dot" style={{ color: 'var(--ok)' }} /> Selesai</span>
              <span style={{ display: 'flex', gap: 5, alignItems: 'center' }}><span className="dot" style={{ color: 'var(--n600)' }} /> Dilewati</span>
            </div>
          </div>
          <div className="cal" style={{ gap: 6 }}>
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((h) => <div className="h" key={h}>{h}</div>)}
            {[0, 1, 2, 3].map((i) => <div key={'b' + i} />)}
            {Array.from({ length: 31 }).map((_, i) => {
              const d = i + 1
              const st = skipped.includes(d) ? 'miss' : status[d]
              return (
                <div key={d} style={{ background: d === 18 ? 'var(--lime-300)' : 'var(--bg)', border: d === 18 ? '1.5px solid var(--green-500)' : 'none', borderRadius: 10, height: 64, padding: 8, textAlign: 'left', fontSize: 12.5, fontWeight: 600 }}>
                  {d}
                  <div style={{ marginTop: 6 }}>
                    {st === 'done' && <span className="badge badge-ok" style={{ fontSize: 10 }}>Selesai</span>}
                    {st === 'miss' && <span className="badge badge-grey" style={{ fontSize: 10 }}>Dilewati</span>}
                    {!st && sched.includes(d) && <span className="badge badge-dark" style={{ fontSize: 10 }}>09.00{extra[d] ? ' +' : ''}</span>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        <div style={{ display: 'grid', gap: 14 }}>
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>Jemputan mendatang</h3>
          {initialPickups.map((p, i) => {
            const isSkipped = skipped.includes(p.d)
            return (
              <div key={p.d} className="pcard" style={{ padding: 18, background: i === 0 ? 'var(--green-50)' : '#fff', opacity: isSkipped ? .55 : 1 }}>
                <div style={{ display: 'flex', gap: 10 }}><I.truck /><div><div style={{ fontWeight: 600 }}>{p.label}{isSkipped && ' · dilewati'}</div><div className="muted small">{p.meta}{extra[p.d] ? ` · +${extra[p.d]} kg` : ''}</div></div></div>
                {!isSkipped ? (
                  <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                    <button className="btn btn-outline btn-sm" style={{ flex: 1, height: 40 }} onClick={() => setModal(p.d)}>Skip</button>
                    <button className="btn btn-ghost btn-sm" style={{ flex: 1, height: 40 }} onClick={() => { setExtra({ ...extra, [p.d]: (extra[p.d] || 0) + 20 }); flash(`Volume ${p.label} ditambah 20 kg`) }}>Tambah volume</button>
                  </div>
                ) : (
                  <button className="btn btn-ghost btn-sm" style={{ marginTop: 10, paddingLeft: 0 }} onClick={() => setSkipped(skipped.filter((x) => x !== p.d))}>Batalkan skip</button>
                )}
              </div>
            )
          })}
          <div className="pcard" style={{ padding: 18 }}>
            <h3 style={{ fontSize: 15.5, marginBottom: 12 }}>Riwayat &amp; bukti serah terima</h3>
            {[['Jum, 15 Jan', '34 kg · 8 L jelantah', 'A', 'Grade A · Bersih'], ['Sel, 12 Jan', '41 kg', 'B', 'Grade B · Cukup'], ['Jum, 8 Jan', 'Dilewati oleh outlet', null]].map(([d, m, g, gl]) => (
              <div key={d} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0' }}>
                <div><div style={{ fontWeight: 600, fontSize: 14 }}>{d}</div><div className="muted" style={{ fontSize: 12 }}>{m}</div></div>
                {g && <span className={`grade${g === 'B' ? ' b' : ''}`}><i>{g}</i>{gl}</span>}
              </div>
            ))}
          </div>
        </div>
      </div>
      {modal && next && (
        <div className="modal-bg" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--warn-sub)', color: 'var(--warn-text)', display: 'grid', placeItems: 'center' }}><I.cal /></span>
              <button onClick={closeModal} style={{ background: 'none', border: 'none' }} aria-label="Tutup"><I.x s={18} /></button>
            </div>
            <h2 style={{ fontSize: 26, marginTop: 16 }}>Lewati jemput {next.label.replace('Jan', 'Januari')}?</h2>
            <p className="muted" style={{ marginTop: 12, fontSize: 14.5 }}>Harga paket tidak berubah. Kapasitas 2 × 37,5 kg yang tidak terpakai dibawa ke jemputan berikutnya di bulan yang sama.</p>
            <div style={{ fontWeight: 600, fontSize: 13, margin: '18px 0 8px' }}>Alasan (opsional)</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{['Tutup sementara', 'Volume sedikit', 'Lainnya'].map((r) => <button key={r} className={`chip${reason === r ? ' on' : ''}`} onClick={() => setReason(r)}>{r}</button>)}</div>
            <div style={{ background: 'var(--bg)', borderRadius: 10, padding: '10px 12px', fontSize: 12.5, color: 'var(--n700)', display: 'flex', gap: 8, alignItems: 'center', marginTop: 16 }}><I.help s={15} /> Batas perubahan: H-1 pukul 12.00.</div>
            <div style={{ display: 'flex', gap: 12, marginTop: 22 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={closeModal}>Batal</button>
              <button className="btn btn-green" style={{ flex: 1.3, height: 52 }} onClick={confirmSkip}>Ya, lewati</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

/* ---------------- D04 Jelantah ---------------- */
export function Jelantah() {
  const { flash } = useOutletContext()
  const [auto, setAuto] = useState(true)
  const [batch, setBatch] = useState('UCO-2701-02')
  const rows = [
    ['15 Jan', 8, 'A', 4300, 'UCO-2701-03'], ['12 Jan', 14, 'A', 4300, 'UCO-2701-02'], ['5 Jan', 16, 'A', 4300, 'UCO-2701-01'],
    ['1 Jan', 12, 'B', 3500, 'UCO-2701-01'], ['29 Des', 12, 'A', 4000, 'UCO-2612-09'],
  ]
  return (
    <>
      <div className="phead">
        <div><div className="ptitle"><span className="serif">Jelantah</span></div><div className="muted small">Saldo, harga acuan, dan jejak setiap liter sampai ke pengolah.</div></div>
        <button className="btn btn-outline" onClick={() => flash('Permintaan pencairan saldo terkirim')}>Cairkan saldo</button>
      </div>
      <div className="kpis">
        <div className="kpi"><div className="muted small">Saldo jelantah</div><div className="v">Rp249.400</div><div className="s">Memotong tagihan Feb</div></div>
        <div className="kpi"><div className="muted small">Liter bulan ini</div><div className="v">62 L</div><div className="s" style={{ color: 'var(--ok-text)' }}><I.arrowUp s={11} /> 4 L dari Desember</div></div>
        <div className="kpi"><div className="muted small">Kualitas</div><div className="v">90% grade A</div><div className="s">Kadar air rendah</div></div>
        <div className="kpi"><div className="muted small">Harga acuan A</div><div className="v">Rp4.300/L</div><div className="muted" style={{ fontSize: 12 }}>Berlaku sejak 1 Jan 2027</div></div>
      </div>
      <div className="p-grid" style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 20, marginTop: 20, alignItems: 'start' }}>
        <div className="pcard" style={{ padding: 0, overflow: 'hidden' }}>
          <h3 style={{ padding: 24 }}>Riwayat setoran</h3>
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead><tr><th>Tanggal</th><th>Liter</th><th>Grade</th><th>Harga/L</th><th>Nilai</th><th>Batch</th></tr></thead>
              <tbody>
                {rows.map(([d, l, g, h, b]) => (
                  <tr key={d} onClick={() => setBatch(b)} style={{ cursor: 'pointer', background: b === batch ? 'var(--green-50)' : undefined }}>
                    <td>{d}</td><td>{l} L</td><td><span className={`grade${g === 'B' ? ' b' : ''}`}><i>{g}</i>Grade {g}</span></td><td>{rupiah(h)}</td><td>{rupiah(l * h)}</td><td>{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div style={{ display: 'grid', gap: 20 }}>
          <div className="pcard">
            <h3>Harga acuan per grade</h3>
            <div className="muted small" style={{ margin: '6px 0 14px' }}>Berlaku 1 Jan 2027 · dikunci saat setoran diterima</div>
            {[['A', 'Grade A · Bersih', 'Rp4.300/L', 'Bersih, kadar air rendah', ''], ['B', 'Grade B · Cukup', 'Rp3.500/L', 'Sedikit endapan', ' b'], ['C', 'Grade C · Perlu sortir', 'Rp2.000/L', 'Banyak endapan / air', ' c']].map(([g, l, p, d, c]) => (
              <div key={g} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 0' }}><span className={`grade${c}`} style={{ minWidth: 150 }}><i>{g}</i>{l}</span><div><div style={{ fontWeight: 700, fontSize: 14 }}>{p}</div><div className="muted" style={{ fontSize: 11.5 }}>{d}</div></div></div>
            ))}
          </div>
          <div className="pcard">
            <h3 style={{ marginBottom: 16 }}>Jejak batch {batch}</h3>
            <div className="timeline">
              {[['Dijemput & disegel', '12 Jan · 09.40 · segel #A-4471', ''], ['QC di hub', '12 Jan · air 0,3% · grade A', ''], ['Masuk batch', '14 Jan · 1.240 L', ''], ['Dikirim ke mitra biodiesel', 'Dijadwalkan 20 Jan', 'cur']].map(([t, d, s]) => (
                <div className="tl" key={t}><span className={`b ${s}`} /><div><div style={{ fontWeight: 600, fontSize: 14 }}>{t}</div><div className="muted" style={{ fontSize: 12 }}>{d}</div></div></div>
              ))}
            </div>
          </div>
          <div className="onboard" style={{ background: 'var(--green-50)', justifyContent: 'flex-start', flexWrap: 'nowrap' }}>
            <button className={`toggle${auto ? ' on' : ''}`} onClick={() => setAuto(!auto)} aria-label="Potong tagihan otomatis" />
            <b style={{ fontSize: 14, fontWeight: 600 }}>Potong tagihan otomatis (maks 70%)</b>
          </div>
        </div>
      </div>
    </>
  )
}

/* ---------------- D05 Tagihan ---------------- */
export function Tagihan() {
  const { flash } = useOutletContext()
  const [paid, setPaid] = useState(false)
  return (
    <>
      <div className="phead"><div><div className="ptitle">Tagihan &amp; <span className="serif">paket</span></div><div className="muted small">Invoice, potongan Saldo Jelantah, dan pengaturan langganan.</div></div></div>
      <div className="p-grid" style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 20, alignItems: 'start' }}>
        <div className="pcard" style={{ background: 'var(--green-500)', color: '#fff' }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 11, fontWeight: 700, letterSpacing: '.06em', color: 'var(--lime-500)' }}>PAKET AKTIF <span className="badge badge-ok" style={{ letterSpacing: 0 }}><span className="dot" style={{ width: 6, height: 6 }} /> Aktif</span></div>
          <div style={{ fontSize: 26, fontWeight: 500, margin: '14px 0 10px' }}>Hemat · Rp525.000/bulan</div>
          <div className="small" style={{ opacity: .9, maxWidth: 340 }}>2×/minggu · 150 kg · Kitchen Bin KB-0192 · kontrak s.d. 2 Juli 2027</div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-lime btn-sm" style={{ height: 42 }} onClick={() => flash('Permintaan naik ke paket Grup terkirim')}>Naik ke Grup</button>
            <button className="btn btn-outline-lime btn-sm" style={{ height: 42 }} onClick={() => flash('Pengaturan langganan dibuka (demo)')}>Kelola langganan</button>
          </div>
        </div>
        <div className="pcard">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b style={{ fontWeight: 600 }}>INV-2027-02 · Februari</b><span className={`badge ${paid ? 'badge-ok' : 'badge-warn'}`}><span className="dot" style={{ width: 6, height: 6 }} /> {paid ? 'Lunas' : 'Jatuh tempo 5 Feb'}</span></div>
          {[['Paket Hemat', 'Rp525.000'], ['Kelebihan volume', 'Rp0'], ['Kredit SLA', 'Rp0'], ['Potongan Saldo Jelantah', '− Rp249.400']].map(([k, v]) => (
            <div className="sum-row" key={k}><span className="muted">{k}</span><b style={{ color: v.startsWith('−') ? 'var(--ok-text)' : undefined }}>{v}</b></div>
          ))}
          <div style={{ borderTop: '1px solid #e5e5e5', marginTop: 8, paddingTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b style={{ fontWeight: 600 }}>Total dibayar</b><span style={{ fontSize: 32, fontWeight: 500, color: 'var(--green-500)' }}>Rp275.600</span></div>
          <div style={{ background: 'var(--bg)', borderRadius: 10, padding: '10px 12px', fontSize: 12, color: 'var(--n700)', display: 'flex', gap: 8, alignItems: 'center', margin: '14px 0' }}><I.qr s={16} /> QRIS · invoice otomatis ke owner@rmpadangjaya.id</div>
          <button className="btn btn-green btn-block" style={{ height: 52 }} disabled={paid} onClick={() => { setPaid(true); flash('Pembayaran demo berhasil') }}>{paid ? 'Sudah dibayar ✓' : 'Bayar sekarang'}</button>
        </div>
      </div>
      <div className="pcard" style={{ padding: 0, overflow: 'hidden', marginTop: 20 }}>
        <h3 style={{ padding: 24 }}>Riwayat invoice</h3>
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead><tr><th>Nomor</th><th>Periode</th><th>Paket</th><th>Potongan saldo</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              <tr><td>INV-2027-02</td><td>Februari 2027</td><td>Hemat</td><td>− Rp249.400</td><td>Rp275.600</td><td><span className={`badge ${paid ? 'badge-ok' : 'badge-warn'}`}><span className="dot" style={{ width: 6, height: 6 }} /> {paid ? 'Lunas' : 'Menunggu'}</span></td></tr>
              <tr><td>INV-2027-01</td><td>Januari 2027</td><td>Hemat</td><td>− Rp228.000</td><td>Rp297.000</td><td><span className="badge badge-ok"><span className="dot" style={{ width: 6, height: 6 }} /> Lunas</span></td></tr>
              <tr><td>TRIAL-2612</td><td>Desember 2026</td><td>Uji coba</td><td>—</td><td>Rp0</td><td><span className="badge" style={{ background: 'var(--green-50)', color: 'var(--green-500)' }}><span className="dot" style={{ width: 6, height: 6 }} /> Uji coba</span></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

/* ---------------- Placeholder pages ---------------- */
export function Segera({ title, desc }) {
  return (
    <div className="pcard empty">
      <span className="ic-box" style={{ width: 52, height: 52, borderRadius: 16 }}><I.sparkle s={22} /></span>
      <div className="ptitle">{title}</div>
      <p className="muted" style={{ maxWidth: 420 }}>{desc}</p>
      <Link to="/portal" className="btn btn-outline" style={{ marginTop: 8 }}>Kembali ke Beranda</Link>
    </div>
  )
}
