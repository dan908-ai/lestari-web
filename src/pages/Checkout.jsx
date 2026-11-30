import { useEffect } from 'react'
import { Link, useNavigate, useParams, Navigate } from 'react-router-dom'
import { Logo, Eyebrow } from '../components/Site.jsx'
import { I } from '../components/Icons.jsx'
import { LogoSvg } from '../components/LogoSvg.jsx'
import { plans, rupiah, useOrder } from '../store.jsx'

const STEPS = ['Paket', 'Usaha & outlet', 'Jadwal survei', 'Ringkasan', 'Pembayaran', 'Selesai']
const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const DAYFULL = { Sen: 'Senin', Sel: 'Selasa', Rab: 'Rabu', Kam: 'Kamis', Jum: 'Jumat', Sab: 'Sabtu' }
// Desember 2026 dimulai hari Selasa
const dayName = (d) => ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'][(d) % 7]

function firstPickup(days) {
  // cari tanggal pertama setelah 7 Des 2026 yang cocok dengan hari jemput
  for (let d = 8; d <= 31; d++) {
    const name = dayName(d)
    if (days.some((k) => DAYFULL[k] === name)) return `${name}, ${d} Desember 2026`
  }
  return '—'
}

function Top({ step }) {
  return (
    <div className="co-top">
      <Link to="/"><Logo h={38} /></Link>
      <div className="stepper">
        {STEPS.map((s, i) => {
          const n = i + 1
          const st = n < step ? 'done' : n === step ? 'cur' : ''
          return (
            <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {i > 0 && <span className={`ln${n <= step ? ' done' : ''}`} />}
              <div className={`s ${st}`}><span className="c">{n < step || (step === 6 && n === 6) ? <I.check s={14} /> : n}</span><span>{s}</span></div>
            </div>
          )
        })}
      </div>
      <a href="mailto:halo@lestari.id" className="small" style={{ display: 'flex', gap: 6, alignItems: 'center', color: 'var(--n700)' }}><I.help s={16} /> Butuh bantuan?</a>
    </div>
  )
}

function Summary({ step }) {
  const { order } = useOrder()
  const p = plans.find((x) => x.id === order.planId)
  const pickup = order.pickupDays.join(' & ')
  return (
    <aside className="summary">
      <h3 style={{ fontSize: 19, fontWeight: 600 }}>Ringkasan pesanan</h3>
      <div className="plan"><div style={{ fontWeight: 600 }}>Paket {p.name}</div><div className="small" style={{ opacity: .85, fontSize: 12 }}>{p.perWeek}×/minggu · {p.capacity > 1000 ? 'kontrak' : p.capacity + ' kg'}{p.id !== 'jemput' ? ' · Kitchen Bin' : ''}</div></div>
      <div className="sum-row"><span className="muted">Outlet</span><b>1 · {order.usaha}</b></div>
      {step >= 4 ? (
        <>
          <div className="sum-row"><span className="muted">Survei</span><b>{dayName(order.surveyDay).slice(0, 3)}, {order.surveyDay} Des · {order.surveyTime}</b></div>
          <div className="sum-row"><span className="muted">Jemput</span><b>{pickup} · 09.00–11.00</b></div>
        </>
      ) : <div className="sum-row"><span className="muted">Periode</span><b>{p.contract}</b></div>}
      <div className="sum-row"><span className="muted">Harga paket</span><b>{p.from ? 'mulai ' : ''}{rupiah(p.price)} / bln</b></div>
      <div className="sum-row"><span className="muted">Bulan pertama</span><b>{order.trial ? 'Uji coba 30 hari' : 'Langsung berbayar'}</b></div>
      <div style={{ borderTop: '1px solid #e5e5e5', marginTop: 10, paddingTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <b style={{ fontWeight: 600 }}>Bayar hari ini</b><span style={{ fontSize: 30, color: 'var(--green-500)', fontWeight: 500 }}>{order.trial ? 'Rp0' : rupiah(p.price)}</span>
      </div>
      {step <= 3 && <div className="onboard" style={{ marginTop: 16, padding: '12px 16px', fontSize: 12.5, flexWrap: 'nowrap', alignItems: 'flex-start', justifyContent: 'flex-start', gap: 10 }}><I.sparkle s={16} /> Tagihan pertama terbit setelah uji coba. Saldo Jelantah langsung memotong tagihan.</div>}
    </aside>
  )
}

function Nav({ step, nextLabel, backTo, onNext, disabled }) {
  const nav = useNavigate()
  return (
    <div className="co-nav">
      <button className="btn btn-ghost" onClick={() => nav(backTo)}>{step === 1 ? 'Kembali ke Harga' : 'Kembali'}</button>
      <button className="btn btn-green" style={{ height: 52, padding: '0 48px', opacity: disabled ? .5 : 1 }} disabled={disabled} onClick={() => { onNext?.(); nav(`/daftar/${step + 1}`) }}>{nextLabel}</button>
    </div>
  )
}

const Head = ({ step, title, sub }) => (
  <div style={{ marginBottom: 24 }}>
    <Eyebrow>Langkah {step} dari 6</Eyebrow>
    <h1 style={{ fontSize: 40, margin: '10px 0 8px' }}>{title}</h1>
    <p className="muted">{sub}</p>
  </div>
)

function S1() {
  const { order, set } = useOrder()
  return (
    <>
      <Head step={1} title={<>Pilih <span className="serif">paket</span> langganan</>} sub="Bisa diganti setelah survei. Paket Hemat direkomendasikan dari hasil kalkulatormu." />
      <div style={{ display: 'grid', gap: 18 }}>
        {plans.map((p) => (
          <div key={p.id} className={`opt${order.planId === p.id ? ' on' : ''}`} onClick={() => set({ planId: p.id })}>
            <span className="radio" />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 18, fontWeight: 600, display: 'flex', gap: 10, alignItems: 'center' }}>{p.name}{p.rec && <span className="badge badge-lime" style={{ fontWeight: 500 }}>Direkomendasikan</span>}</div>
              <div className="muted small" style={{ marginTop: 4 }}>{p.meta}</div>
            </div>
            <div style={{ textAlign: 'right' }}><div style={{ fontWeight: 700, color: 'var(--green-500)', fontSize: 17 }}>{p.from ? 'mulai ' : ''}{rupiah(p.price)}</div><div className="muted" style={{ fontSize: 11.5 }}>/outlet/bulan</div></div>
          </div>
        ))}
        <div className="onboard" style={{ justifyContent: 'flex-start', flexWrap: 'nowrap' }}>
          <button className={`toggle${order.trial ? ' on' : ''}`} onClick={() => set({ trial: !order.trial })} aria-label="Uji coba 30 hari" />
          <div><div style={{ fontWeight: 600, fontSize: 14 }}>Mulai dengan uji coba 30 hari</div><div className="small muted">Kitchen Bin dipasang, jemput 1×/minggu, laporan di akhir bulan. Bayar setelah kamu yakin.</div></div>
        </div>
      </div>
      <Nav step={1} backTo="/harga" nextLabel="Lanjut: Data usaha" />
    </>
  )
}

function F({ label, k, pre, hint, type }) {
  const { order, set } = useOrder()
  return (
    <div className="field">
      <label>{label}</label>
      <div className="input">{pre && <span className="pre">{pre}</span>}<input type={type || 'text'} value={order[k]} onChange={(e) => set({ [k]: e.target.value })} /></div>
      {hint && <span className="hint">{hint}</span>}
    </div>
  )
}

function S2() {
  const { order, set } = useOrder()
  const p = plans.find((x) => x.id === order.planId)
  const kgMonth = Math.round((Number(order.kg) || 0) * 4.3)
  const over = kgMonth > p.capacity && p.id !== 'grup'
  return (
    <>
      <Head step={2} title={<>Data <span className="serif">usaha &amp; outlet</span></>} sub="Dipakai untuk kontrak, invoice, dan rute jemput." />
      <div className="panel-white">
        <h3 style={{ fontSize: 19, fontWeight: 600, marginBottom: 20 }}>Data usaha</h3>
        <div className="grid2">
          <F label="Nama usaha" k="usaha" /><F label="NIB (opsional)" k="nib" />
          <F label="Penanggung jawab" k="pic" /><F label="Nomor WhatsApp" k="wa" pre="+62" hint="OTP dikirim ke nomor ini" />
          <F label="Email untuk invoice" k="email" type="email" />
        </div>
      </div>
      <div className="panel-white" style={{ marginTop: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}><h3 style={{ fontSize: 19, fontWeight: 600 }}>Outlet 1</h3><span style={{ color: 'var(--err-text)', fontWeight: 600, fontSize: 13 }}>Hapus</span></div>
        <div className="map" style={{ margin: '18px 0 20px' }}>
          <span style={{ position: 'absolute', left: '50%', top: '30%', width: 22, height: 22, marginLeft: -11, borderRadius: '50%', background: 'var(--green-950)', border: '4px solid var(--lime-500)' }} />
          <span className="node-lbl" style={{ left: '50%', top: '52%' }}>{order.alamat.split(',')[0]}, Surabaya</span>
        </div>
        <div style={{ display: 'grid', gap: 20 }}>
          <F label="Alamat outlet" k="alamat" />
          <div className="grid2">
            <F label="Jam bongkar" k="jam" /><F label="Estimasi food waste / minggu" k="kg" pre="kg" />
            <F label="Estimasi jelantah / minggu" k="liter" pre="L" />
            <div className="field"><label>Akses kendaraan</label><div style={{ display: 'flex', gap: 8 }}>{['Motor', 'Pick-up', 'Truk kecil'].map((a) => <button key={a} className={`chip${order.akses === a ? ' on' : ''}`} onClick={() => set({ akses: a })}>{a}</button>)}</div></div>
          </div>
        </div>
        {over && (
          <div className="onboard" style={{ marginTop: 20, background: 'var(--ok-sub)', color: 'var(--ok-text)', justifyContent: 'flex-start', flexWrap: 'nowrap', fontSize: 13.5 }}>
            <I.check /> Estimasi {order.kg} kg/minggu (± {kgMonth} kg/bulan) melebihi kapasitas {p.name} {p.capacity} kg/bulan. Kami sarankan jemput lebih sering atau paket Grup — bisa diputuskan saat survei.
          </div>
        )}
      </div>
      <button className="btn btn-block" style={{ marginTop: 20, border: '1.5px dashed #999', color: 'var(--green-500)', height: 52, background: 'transparent' }}><I.plus /> Tambah outlet</button>
      <Nav step={2} backTo="/daftar/1" nextLabel="Lanjut: Jadwal survei" disabled={!order.usaha || !order.email} />
    </>
  )
}

function S3() {
  const { order, set } = useOrder()
  const p = plans.find((x) => x.id === order.planId)
  const blanks = 1 // Des 2026 mulai Selasa
  const toggleDay = (d) => {
    const has = order.pickupDays.includes(d)
    const next = has ? order.pickupDays.filter((x) => x !== d) : [...order.pickupDays, d]
    set({ pickupDays: DAYS.filter((x) => next.includes(x)) })
  }
  return (
    <>
      <Head step={3} title={<>Jadwalkan <span className="serif">survei</span> &amp; jadwal jemput</>} sub="Survei 30 menit di dapurmu. Tim memasang Kitchen Bin di hari yang sama jika memungkinkan." />
      <div className="panel-white">
        <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 18 }}>Pilih tanggal survei · Desember 2026</h3>
        <div className="cal">
          {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((h) => <div className="h" key={h}>{h}</div>)}
          {Array.from({ length: blanks }).map((_, i) => <div key={'b' + i} />)}
          {Array.from({ length: 31 }).map((_, i) => {
            const d = i + 1
            const sunday = (d + blanks) % 7 === 0
            const off = d === 1 || sunday
            return <button key={d} className={`d${off ? ' off' : ''}${order.surveyDay === d ? ' on' : ''}`} disabled={off} onClick={() => set({ surveyDay: d })}>{d}</button>
          })}
        </div>
        <div style={{ fontWeight: 600, fontSize: 13.5, margin: '22px 0 10px' }}>Jam survei · {dayName(order.surveyDay)}, {order.surveyDay} Desember</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{['08.00', '09.00', '10.00', '13.00', '14.00', '15.00'].map((t) => <button key={t} className={`chip${order.surveyTime === t ? ' on' : ''}`} onClick={() => set({ surveyTime: t })}>{t}</button>)}</div>
      </div>
      <div className="panel-white" style={{ marginTop: 20 }}>
        <h3 style={{ fontSize: 18, fontWeight: 600, display: 'flex', gap: 10, alignItems: 'center' }}><I.truck /> Usulan jadwal jemput berulang</h3>
        <p className="muted small" style={{ margin: '10px 0 14px' }}>Sesuai paket {p.name} ({p.perWeek}×/minggu) dan jam bongkar {order.jam}. Bisa diubah kapan saja dari portal.</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{DAYS.map((d) => <button key={d} className={`chip${order.pickupDays.includes(d) ? ' on' : ''}`} onClick={() => toggleDay(d)}>{d}</button>)}</div>
        {order.pickupDays.length !== p.perWeek && <p className="hint" style={{ marginTop: 10, color: 'var(--warn-text)' }}>Paket {p.name} mencakup {p.perWeek} hari jemput per minggu (dipilih: {order.pickupDays.length}).</p>}
        <div className="ochip" style={{ marginTop: 16, background: 'var(--green-50)', color: 'var(--green-500)', padding: '10px 14px', fontSize: 13 }}><I.cal s={15} /> Jemput pertama: {firstPickup(order.pickupDays)} · 09.00–11.00</div>
      </div>
      <Nav step={3} backTo="/daftar/2" nextLabel="Lanjut: Ringkasan" disabled={!order.pickupDays.length} />
    </>
  )
}

function S4() {
  const { order, set } = useOrder()
  const nav = useNavigate()
  const p = plans.find((x) => x.id === order.planId)
  const rows = [
    ['Usaha', `${order.usaha} · NIB ${order.nib || '—'} · ${order.pic}`, 2],
    ['Outlet 1', `${order.alamat} · bongkar ${order.jam} · akses ${order.akses.toLowerCase()}`, 2],
    ['Paket', `${p.name} · ${p.perWeek}×/minggu · ${p.capacity > 1000 ? 'kontrak' : 'kapasitas ' + p.capacity + ' kg/bulan'}${p.id !== 'jemput' ? ' · Kitchen Bin dipinjamkan' : ''}`, 1],
    ['Survei', `${dayName(order.surveyDay)}, ${order.surveyDay} Desember 2026 · ${order.surveyTime}`, 3],
    ['Jemput', `${order.pickupDays.map((d) => DAYFULL[d]).join(' & ')} · 09.00–11.00 · mulai ${firstPickup(order.pickupDays).split(', ')[1]}`, 3],
    ['Tagihan', `${rupiah(p.price)}/bulan${order.trial ? ' setelah uji coba 30 hari' : ''}, dipotong Saldo Jelantah (maks 70%)`, 1],
  ]
  return (
    <>
      <Head step={4} title={<>Ringkasan &amp; <span className="serif">kontrak</span></>} sub="Periksa sekali lagi sebelum melanjutkan." />
      <div className="panel-white" style={{ display: 'grid', gap: 14 }}>
        {rows.map(([k, v, s]) => (
          <div key={k} style={{ display: 'grid', gridTemplateColumns: '110px 1fr auto', gap: 16, fontSize: 14.5 }}>
            <b style={{ fontSize: 13 }}>{k}</b><span>{v}</span><button className="btn-ghost" style={{ border: 'none', background: 'none', fontWeight: 700, fontSize: 13, color: 'var(--green-500)' }} onClick={() => nav(`/daftar/${s}`)}>Ubah</button>
          </div>
        ))}
      </div>
      <div className="panel-white" style={{ marginTop: 20, background: 'var(--green-50)' }}>
        <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 12 }}>Syarat penting</h3>
        <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7, fontSize: 14.5 }}>
          <li>Kontrak minimum {p.id === 'grup' ? '12' : p.id === 'hemat' ? '6' : '1'} bulan dihitung sejak uji coba selesai.</li>
          <li>Kitchen Bin tetap milik Lestari; dikembalikan saat berhenti. Berhenti sebelum masa kontrak dikenai biaya pengembalian sesuai sisa nilai perangkat.</li>
          <li>Kelebihan volume di atas 20% kapasitas ditagih per kg.</li>
          <li>Skip atau tambah volume paling lambat H-1 pukul 12.00.</li>
          <li>Jika Lestari gagal menjemput, kredit SLA otomatis masuk tagihan berikutnya.</li>
          <li>Foto setoran hanya bisa dilihat akun bisnismu.</li>
        </ul>
      </div>
      <label style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 22, fontSize: 14 }}><input type="checkbox" checked={order.agree} onChange={(e) => set({ agree: e.target.checked })} style={{ accentColor: '#084734', width: 18, height: 18 }} /> Saya menyetujui Syarat Layanan &amp; Kebijakan Privasi Lestari</label>
      <label style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 12, fontSize: 14 }}><input type="checkbox" checked={order.waReminder} onChange={(e) => set({ waReminder: e.target.checked })} style={{ accentColor: '#084734', width: 18, height: 18 }} /> Kirim pengingat jadwal jemput via WhatsApp</label>
      <Nav step={4} backTo="/daftar/3" nextLabel="Lanjut: Pembayaran" disabled={!order.agree} />
    </>
  )
}

function S5() {
  const { order, set } = useOrder()
  const opts = [['qris', I.qr, 'QRIS', 'Scan dari aplikasi bank atau e-wallet apa pun'], ['va', I.bank, 'Virtual Account', 'Transfer dari bank pilihanmu, terverifikasi otomatis'], ['card', I.card, 'Kartu kredit / debit', 'Debit otomatis setiap bulan']]
  return (
    <>
      <Head step={5} title={<>Metode <span className="serif">pembayaran</span></>} sub={order.trial ? 'Uji coba 30 hari: tidak ada tagihan hari ini. Simpan metode untuk tagihan pertama.' : 'Pilih metode untuk tagihan bulan pertama.'} />
      <div style={{ display: 'grid', gap: 16 }}>
        {opts.map(([id, Ic, t, d]) => (
          <div key={id} className={`opt${order.pay === id ? ' on' : ''}`} onClick={() => set({ pay: id })}>
            <span className="radio" />
            <span style={{ width: 36, height: 36, borderRadius: 10, display: 'grid', placeItems: 'center', background: order.pay === id ? 'var(--green-500)' : 'var(--bg)', color: order.pay === id ? '#fff' : 'var(--n700)' }}><Ic /></span>
            <div><div style={{ fontWeight: 600 }}>{t}</div><div className="muted small">{d}</div></div>
          </div>
        ))}
        <div className="opt" style={{ cursor: 'default', padding: '14px 18px' }}>
          <button className={`toggle${order.autoInvoice ? ' on' : ''}`} onClick={() => set({ autoInvoice: !order.autoInvoice })} aria-label="Invoice otomatis" />
          <span style={{ fontSize: 14.5 }}>Terbitkan invoice otomatis &amp; kirim ke {order.email}</span>
        </div>
        <p className="muted" style={{ fontSize: 12, display: 'flex', gap: 8, alignItems: 'center' }}><I.lock /> Data pembayaran diproses oleh payment gateway berlisensi. Lestari tidak menyimpan nomor kartumu. (Prototipe: tidak ada transaksi sungguhan.)</p>
      </div>
      <Nav step={5} backTo="/daftar/4" nextLabel={order.trial ? 'Konfirmasi & mulai uji coba' : 'Konfirmasi & bayar'} />
    </>
  )
}

function S6() {
  const { order } = useOrder()
  const p = plans.find((x) => x.id === order.planId)
  const nav = useNavigate()
  const steps = [
    ['Survei dapur', `${dayName(order.surveyDay)}, ${order.surveyDay} Des 2026 · ${order.surveyTime} · tim akan menghubungi via WA`, 'cur'],
    ['Kitchen Bin dipasang', 'Setelah survei · staf dapur dapat panduan 10 menit', 'todo'],
    ['Jemput pertama', `${firstPickup(order.pickupDays).replace(' Desember', ' Des')} · 09.00–11.00`, 'todo'],
    ['Laporan pertama', 'Akhir uji coba · di Portal Mitra', 'todo'],
  ]
  return (
    <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ position: 'relative', width: 230, height: 230, margin: '10px 0 30px' }}>
        <div style={{ position: 'absolute', inset: -30, borderRadius: '50%', background: 'radial-gradient(circle, rgba(206,241,123,.8), rgba(206,241,123,0) 65%)' }} />
        <div style={{ position: 'absolute', inset: 0, border: '1px solid #999', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', inset: 38, border: '1px solid #999', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)' }}><LogoSvg mark h={88} /></div>
        <span style={{ position: 'absolute', right: 30, bottom: 30, width: 40, height: 40, borderRadius: '50%', background: 'var(--green-500)', color: 'var(--lime-500)', display: 'grid', placeItems: 'center', border: '3px solid #fff' }}><I.check /></span>
      </div>
      <h1 style={{ fontSize: 40, maxWidth: 600 }}>Selamat datang di Lestari, <span className="serif">{order.usaha}!</span></h1>
      <p className="muted" style={{ fontSize: 16.5, maxWidth: 520, marginTop: 14 }}>{order.trial ? `Uji coba 30 hari paket ${p.name} sudah aktif.` : `Paket ${p.name} sudah aktif.`} Detail dan invoice sudah dikirim ke {order.email} dan WhatsApp.</p>
      <div className="panel-white" style={{ textAlign: 'left', width: '100%', maxWidth: 490, marginTop: 28 }}>
        <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 14 }}>Langkah berikutnya</h3>
        <div className="timeline">
          {steps.map(([t, d, s]) => (
            <div className="tl" key={t} style={{ '--c': 0 }}>
              <span className={`b ${s}`} />
              <div><div style={{ fontWeight: 600, fontSize: 14, color: s === 'todo' ? 'var(--n700)' : 'inherit' }}>{t}</div><div className="muted" style={{ fontSize: 12 }}>{d}</div></div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 24, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button className="btn btn-green" style={{ height: 52, padding: '0 50px' }} onClick={() => nav('/portal')}>Buka Portal Mitra</button>
        <button className="btn btn-outline" style={{ height: 52, padding: '0 36px' }} onClick={() => window.print()}>Unduh ringkasan (PDF)</button>
      </div>
    </div>
  )
}

export default function Checkout() {
  const { step: s } = useParams()
  const step = Number(s)
  useEffect(() => { window.scrollTo(0, 0) }, [step])
  if (!(step >= 1 && step <= 6)) return <Navigate to="/daftar/1" replace />
  const Body = [S1, S2, S3, S4, S5, S6][step - 1]
  return (
    <div style={{ minHeight: '100vh' }}>
      <Top step={step} />
      <div className={`co-main${step === 6 ? ' single' : ''}`}>
        <div><Body /></div>
        {step < 6 && <Summary step={step} />}
      </div>
    </div>
  )
}
