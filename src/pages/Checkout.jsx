import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, Navigate } from 'react-router-dom'
import { Logo, Eyebrow } from '../components/Site.jsx'
import { I } from '../components/Icons.jsx'
import { LogoSvg } from '../components/LogoSvg.jsx'
import { plans, rupiah, useOrder, planById } from '../store.jsx'
import { DAYS, DAYFULL } from '../../shared/plans.js'
import { api } from '../lib/api.js'
import { useApi, useAuth, useDocTitle, fmtDate } from '../lib/hooks.jsx'

const STEPS = ['Paket', 'Usaha & akun', 'Jadwal survei', 'Ringkasan', 'Pembayaran', 'Selesai']
const DEFAULT_DAYS = { jemput: ['Sel'], hemat: ['Sel', 'Jum'], grup: ['Sen', 'Rab', 'Jum'] }
const WEEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const dayKey = (iso) => WEEK[new Date(iso + 'T00:00:00Z').getUTCDay()]
const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10)

function firstPickup(surveyDate, days) {
  if (!surveyDate || !days.length) return null
  const start = addDays(surveyDate, 2)
  for (let i = 0; i < 14; i++) { const d = addDays(start, i); if (days.includes(dayKey(d))) return d }
  return null
}

/* Validasi di sisi klien — server memvalidasi ulang dengan aturan yang sama. */
function validate(step, o) {
  const e = {}
  const p = planById(o.planId)
  if (step === 2) {
    if (o.usaha.trim().length < 2) e.usaha = 'Isi nama usaha.'
    if (o.nib && !/^[\d\s]{0,20}$/.test(o.nib)) e.nib = 'NIB hanya berisi angka.'
    if (o.pic.trim().length < 2) e.pic = 'Isi nama penanggung jawab.'
    if (!/^8\d{7,12}$/.test(String(o.wa).replace(/\D/g, '').replace(/^(62|0)/, ''))) e.wa = 'Contoh: 812 3456 7890.'
    if (!/^\S+@\S+\.\S+$/.test(o.email)) e.email = 'Masukkan email yang valid.'
    if (o.password.length < 8 || !/[A-Za-z]/.test(o.password) || !/\d/.test(o.password)) e.password = 'Minimal 8 karakter, berisi huruf dan angka.'
    if (o.alamat.trim().length < 8) e.alamat = 'Isi alamat outlet yang lengkap.'
    if (o.jam.trim().length < 3) e.jam = 'Isi jam bongkar.'
    if (o.kg !== '' && (Number.isNaN(Number(o.kg)) || Number(o.kg) < 0)) e.kg = 'Isi angka.'
    if (o.liter !== '' && (Number.isNaN(Number(o.liter)) || Number(o.liter) < 0)) e.liter = 'Isi angka.'
  }
  if (step === 3) {
    if (!o.surveyDate) e.surveyDate = 'Pilih tanggal survei.'
    if (o.pickupDays.length !== p.perWeek) e.pickupDays = `Pilih tepat ${p.perWeek} hari jemput untuk paket ${p.name}.`
  }
  if (step === 4 && !o.agree) e.agree = 'Setujui Syarat Layanan untuk melanjutkan.'
  return e
}
const FIELD_STEP = { usaha: 2, nib: 2, pic: 2, wa: 2, email: 2, password: 2, alamat: 2, jam: 2, kg: 2, liter: 2, akses: 2, surveyDate: 3, surveyTime: 3, pickupDays: 3, agree: 4 }

function Top({ step }) {
  return (
    <header className="co-top">
      <Link to="/" aria-label="Beranda Lestari"><Logo h={38} /></Link>
      <ol className="stepper" aria-label="Langkah pendaftaran">
        {STEPS.map((s, i) => {
          const n = i + 1
          const st = n < step || step === 6 ? 'done' : n === step ? 'cur' : ''
          return (
            <li key={s} style={{ display: 'flex', alignItems: 'center', gap: 10 }} aria-current={n === step ? 'step' : undefined}>
              {i > 0 && <span className={`ln${n <= step ? ' done' : ''}`} />}
              <div className={`s ${st}`}><span className="c">{st === 'done' ? <I.check s={14} /> : n}</span><span>{s}</span></div>
            </li>
          )
        })}
      </ol>
      <a href="mailto:halo@lestari.id?subject=Bantuan%20pendaftaran%20Lestari" className="small help-link"><I.help s={16} /> Butuh bantuan?</a>
    </header>
  )
}

function Summary({ step }) {
  const { order } = useOrder()
  const p = planById(order.planId)
  return (
    <aside className="summary" aria-label="Ringkasan pesanan">
      <h2 style={{ fontSize: 19, fontWeight: 600 }}>Ringkasan pesanan</h2>
      <div className="plan"><div style={{ fontWeight: 600 }}>Paket {p.name}</div><div className="small" style={{ opacity: .85, fontSize: 12 }}>{p.perWeek}×/minggu · {p.capacity > 1000 ? 'kontrak' : p.capacity + ' kg'}{p.bin ? ' · Kitchen Bin' : ''}</div></div>
      <div className="sum-row"><span className="muted">Usaha</span><b>{order.usaha || '—'}</b></div>
      {step >= 3 && order.surveyDate && <div className="sum-row"><span className="muted">Survei</span><b>{fmtDate(order.surveyDate)} · {order.surveyTime}</b></div>}
      {step >= 3 && <div className="sum-row"><span className="muted">Jemput</span><b>{order.pickupDays.join(' & ') || '—'} · 09.00–11.00</b></div>}
      <div className="sum-row"><span className="muted">Periode</span><b>{p.contract}</b></div>
      <div className="sum-row"><span className="muted">Harga paket</span><b>{p.from ? 'mulai ' : ''}{rupiah(p.price)} / bln</b></div>
      <div className="sum-row"><span className="muted">Bulan pertama</span><b>{order.trial ? 'Uji coba 30 hari' : 'Langsung berbayar'}</b></div>
      <div className="sum-total">
        <b style={{ fontWeight: 600 }}>Bayar hari ini</b><span>{order.trial ? 'Rp0' : rupiah(p.price)}</span>
      </div>
      {step <= 3 && <div className="note-lime"><I.sparkle s={16} /> Tagihan pertama terbit setelah uji coba. Saldo Jelantah langsung memotong tagihan.</div>}
    </aside>
  )
}

function Nav({ step, nextLabel, onNext, busy }) {
  const nav = useNavigate()
  return (
    <div className="co-nav">
      <button type="button" className="btn btn-ghost" onClick={() => nav(step === 1 ? '/harga' : `/daftar/${step - 1}`)}><span className="flip"><I.arrowR s={14} /></span> {step === 1 ? 'Kembali ke Harga' : 'Kembali'}</button>
      <button type="button" className="btn btn-green btn-next" disabled={busy} onClick={onNext}>{busy ? <span className="spinner sm" /> : nextLabel}</button>
    </div>
  )
}

const Head = ({ step, title, sub }) => (
  <div style={{ marginBottom: 24 }}>
    <Eyebrow>Langkah {step} dari 6</Eyebrow>
    <h1 className="co-h1" tabIndex={-1}>{title}</h1>
    <p className="muted">{sub}</p>
  </div>
)

function useStepNav(step) {
  const { order } = useOrder()
  const nav = useNavigate()
  const [errors, setErrors] = useState({})
  const next = () => {
    const e = validate(step, order)
    setErrors(e)
    if (Object.keys(e).length) {
      setTimeout(() => document.querySelector('[aria-invalid="true"], .field-error')?.closest('.field, .panel-white, label')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 30)
      document.querySelector('[aria-invalid="true"]')?.focus?.()
      return
    }
    nav(`/daftar/${step + 1}`)
  }
  return { errors, setErrors, next }
}

const FieldError = ({ id, msg }) => (msg ? <span id={id} className="field-error" role="alert">{msg}</span> : null)

function F({ label, k, pre, hint, type, errors, autoComplete, inputMode, placeholder, optional }) {
  const { order, set } = useOrder()
  const id = `f-${k}`
  const err = errors?.[k]
  return (
    <div className="field">
      <label htmlFor={id}>{label}{optional && <span className="muted" style={{ fontWeight: 400 }}> (opsional)</span>}</label>
      <div className={`input${err ? ' invalid' : ''}`}>
        {pre && <span className="pre">{pre}</span>}
        <input id={id} type={type || 'text'} value={order[k]} autoComplete={autoComplete} inputMode={inputMode} placeholder={placeholder}
          aria-invalid={err ? 'true' : undefined} aria-describedby={err ? `${id}-err` : hint ? `${id}-hint` : undefined}
          onChange={(e) => set({ [k]: e.target.value })} />
      </div>
      {err ? <FieldError id={`${id}-err`} msg={err} /> : hint && <span id={`${id}-hint`} className="hint">{hint}</span>}
    </div>
  )
}

function S1() {
  const { order, set } = useOrder()
  const { next } = useStepNav(1)
  const choose = (id) => set({ planId: id, pickupDays: DEFAULT_DAYS[id] })
  return (
    <>
      <Head step={1} title={<>Pilih <span className="serif">paket</span> langganan</>} sub="Bisa diganti setelah survei. Belum yakin? Mulai saja dengan uji coba 30 hari." />
      <div role="radiogroup" aria-label="Paket langganan" style={{ display: 'grid', gap: 18 }}>
        {plans.map((p) => (
          <button type="button" role="radio" aria-checked={order.planId === p.id} key={p.id} className={`opt${order.planId === p.id ? ' on' : ''}`} onClick={() => choose(p.id)}>
            <span className="radio" />
            <div style={{ flex: 1, textAlign: 'left' }}>
              <div style={{ fontSize: 18, fontWeight: 600, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>{p.name}{p.rec && <span className="badge badge-lime" style={{ fontWeight: 500 }}>Paling banyak dipilih</span>}</div>
              <div className="muted small" style={{ marginTop: 4 }}>{p.meta}</div>
            </div>
            <div style={{ textAlign: 'right' }}><div style={{ fontWeight: 700, color: 'var(--green-500)', fontSize: 17 }}>{p.from ? 'mulai ' : ''}{rupiah(p.price)}</div><div className="muted" style={{ fontSize: 11.5 }}>/outlet/bulan</div></div>
          </button>
        ))}
        <label className="onboard toggle-row">
          <input type="checkbox" className="sr-only" checked={order.trial} onChange={(e) => set({ trial: e.target.checked })} />
          <span className={`toggle${order.trial ? ' on' : ''}`} aria-hidden="true" />
          <div><div style={{ fontWeight: 600, fontSize: 14 }}>Mulai dengan uji coba 30 hari</div><div className="small muted">Perangkat dipasang, jemput sesuai paket, laporan di akhir bulan. Bayar setelah kamu yakin.</div></div>
        </label>
      </div>
      <Nav step={1} nextLabel="Lanjut: Data usaha" onNext={next} />
    </>
  )
}

function S2() {
  const { order, set } = useOrder()
  const { user } = useAuth()
  const { errors, next } = useStepNav(2)
  const p = planById(order.planId)
  const kgMonth = Math.round((Number(order.kg) || 0) * 4.3)
  const over = kgMonth > p.capacity && p.id !== 'grup'
  const [showPw, setShowPw] = useState(false)
  return (
    <>
      <Head step={2} title={<>Data <span className="serif">usaha &amp; akun</span></>} sub="Dipakai untuk kontrak, invoice, rute jemput, dan login Portal Mitra." />
      {user && <div className="note-warn" style={{ marginBottom: 20 }}><I.help s={16} /> Kamu sedang masuk sebagai {user.email}. Pendaftaran ini akan membuat akun baru terpisah.</div>}
      <div className="panel-white">
        <h2 className="panel-h">Data usaha</h2>
        <div className="grid2">
          <F label="Nama usaha" k="usaha" errors={errors} autoComplete="organization" placeholder="mis. RM Padang Jaya" />
          <F label="NIB" k="nib" errors={errors} inputMode="numeric" optional />
          <F label="Penanggung jawab" k="pic" errors={errors} autoComplete="name" />
          <F label="Nomor WhatsApp" k="wa" pre="+62" errors={errors} autoComplete="tel-national" inputMode="tel" placeholder="812 3456 7890" hint="Untuk konfirmasi survei & pengingat jemput" />
        </div>
      </div>
      <div className="panel-white" style={{ marginTop: 20 }}>
        <h2 className="panel-h">Akun Portal Mitra</h2>
        <div className="grid2">
          <F label="Email (login & invoice)" k="email" type="email" errors={errors} autoComplete="email" inputMode="email" placeholder="nama@usahamu.id" />
          <div className="field">
            <label htmlFor="f-password">Buat kata sandi</label>
            <div className={`input${errors.password ? ' invalid' : ''}`}>
              <input id="f-password" type={showPw ? 'text' : 'password'} value={order.password} autoComplete="new-password"
                aria-invalid={errors.password ? 'true' : undefined} aria-describedby="f-password-hint"
                onChange={(e) => set({ password: e.target.value })} />
              <button type="button" className="input-btn" onClick={() => setShowPw(!showPw)} aria-pressed={showPw}>{showPw ? 'Sembunyikan' : 'Tampilkan'}</button>
            </div>
            {errors.password ? <FieldError id="f-password-hint" msg={errors.password} /> : <PwStrength pw={order.password} />}
          </div>
        </div>
      </div>
      <div className="panel-white" style={{ marginTop: 20 }}>
        <h2 className="panel-h">Outlet</h2>
        <div style={{ display: 'grid', gap: 20 }}>
          <F label="Alamat outlet" k="alamat" errors={errors} autoComplete="street-address" placeholder="Jalan, nomor, kecamatan, Surabaya" />
          <div className="grid2">
            <F label="Jam bongkar" k="jam" errors={errors} hint="Kapan petugas boleh menjemput" />
            <div className="field">
              <span className="label">Akses kendaraan</span>
              <div className="chips" role="radiogroup" aria-label="Akses kendaraan">{['Motor', 'Pick-up', 'Truk kecil'].map((a) => <button type="button" role="radio" aria-checked={order.akses === a} key={a} className={`chip${order.akses === a ? ' on' : ''}`} onClick={() => set({ akses: a })}>{a}</button>)}</div>
            </div>
            <F label="Estimasi food waste / minggu" k="kg" pre="kg" errors={errors} inputMode="decimal" optional />
            <F label="Estimasi jelantah / minggu" k="liter" pre="L" errors={errors} inputMode="decimal" optional />
          </div>
        </div>
        {over && (
          <div className="note-ok" style={{ marginTop: 20 }}>
            <I.help s={16} /> Estimasi {order.kg} kg/minggu (± {kgMonth} kg/bulan) melebihi kapasitas {p.name} {p.capacity} kg/bulan. Kami sarankan paket Grup atau jemput lebih sering, bisa diputuskan saat survei.
          </div>
        )}
        <p className="hint" style={{ marginTop: 16 }}>Punya lebih dari satu outlet? Tambahkan saat survei bersama tim Lestari.</p>
      </div>
      <Nav step={2} nextLabel="Lanjut: Jadwal survei" onNext={next} />
    </>
  )
}

function PwStrength({ pw }) {
  const score = [pw.length >= 8, /[A-Za-z]/.test(pw) && /\d/.test(pw), pw.length >= 12 || /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length
  const label = ['Minimal 8 karakter, berisi huruf dan angka', 'Lemah', 'Cukup', 'Kuat'][pw ? score : 0]
  return (
    <span id="f-password-hint" className="hint pw-meter" data-score={pw ? score : 0}>
      <i /><i /><i /> {label}
    </span>
  )
}

function S3() {
  const { order, set } = useOrder()
  const { errors, next } = useStepNav(3)
  const { data, error, loading, reload } = useApi('/availability')
  const p = planById(order.planId)
  const days = data?.days || []
  const selected = days.find((d) => d.date === order.surveyDate)

  // Bila tanggal tersimpan sudah lewat / tidak tersedia, kosongkan.
  useEffect(() => {
    if (data && order.surveyDate && !days.some((d) => d.date === order.surveyDate && !d.closed)) set({ surveyDate: null })
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (selected && !selected.slots.find((s) => s.time === order.surveyTime && s.left > 0)) {
      const free = selected.slots.find((s) => s.left > 0)
      if (free) set({ surveyTime: free.time })
    }
  }, [order.surveyDate, data]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggleDay = (d) => {
    const has = order.pickupDays.includes(d)
    let nextDays = has ? order.pickupDays.filter((x) => x !== d) : [...order.pickupDays, d]
    if (!has && nextDays.length > p.perWeek) nextDays = nextDays.slice(nextDays.length - p.perWeek)
    set({ pickupDays: DAYS.filter((x) => nextDays.includes(x)) })
  }
  const lead = days.length ? (new Date(days[0].date + 'T00:00:00Z').getUTCDay() + 6) % 7 : 0
  const fp = firstPickup(order.surveyDate, order.pickupDays)

  return (
    <>
      <Head step={3} title={<>Jadwalkan <span className="serif">survei</span> &amp; jemput</>} sub="Survei 30 menit di dapurmu, gratis. Perangkat dipasang di hari yang sama jika memungkinkan." />
      <div className={`panel-white${errors.surveyDate ? ' panel-invalid' : ''}`}>
        <h2 className="panel-h">Pilih tanggal survei · 3 minggu ke depan</h2>
        {loading && !data && <div className="cal">{Array.from({ length: 21 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 46, borderRadius: 12 }} />)}</div>}
        {error && <div className="note-warn">{error.message} <button className="btn btn-ghost btn-sm" onClick={reload}>Coba lagi</button></div>}
        {data && (
          <div className="cal" role="grid" aria-label="Tanggal survei">
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((h) => <div className="h" key={h} role="columnheader">{h}</div>)}
            {Array.from({ length: lead }).map((_, i) => <div key={'b' + i} />)}
            {days.map((d) => {
              const full = !d.closed && d.slots.every((s) => s.left === 0)
              const off = d.closed || full
              const dd = new Date(d.date + 'T00:00:00Z').getUTCDate()
              return (
                <button type="button" key={d.date} className={`d${off ? ' off' : ''}${order.surveyDate === d.date ? ' on' : ''}`} disabled={off}
                  aria-pressed={order.surveyDate === d.date} aria-label={`${fmtDate(d.date, { full: true })}${d.closed ? ', tutup' : full ? ', penuh' : ''}`}
                  onClick={() => set({ surveyDate: d.date })}>
                  {dd}{(dd === 1 || d === days[0]) && <small>{fmtDate(d.date, { weekday: false }).split(' ')[1]}</small>}
                </button>
              )
            })}
          </div>
        )}
        <FieldError msg={errors.surveyDate} />
        {selected && (
          <>
            <div style={{ fontWeight: 600, fontSize: 13.5, margin: '22px 0 10px' }}>Jam survei · {fmtDate(selected.date, { full: true })}</div>
            <div className="chips" role="radiogroup" aria-label="Jam survei">
              {selected.slots.map((s) => (
                <button type="button" role="radio" aria-checked={order.surveyTime === s.time} key={s.time} disabled={s.left === 0} className={`chip${order.surveyTime === s.time ? ' on' : ''}`} onClick={() => set({ surveyTime: s.time })}>
                  {s.time}{s.left === 0 ? ' · penuh' : s.left === 1 ? ' · sisa 1' : ''}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <div className={`panel-white${errors.pickupDays ? ' panel-invalid' : ''}`} style={{ marginTop: 20 }}>
        <h2 className="panel-h" style={{ display: 'flex', gap: 10, alignItems: 'center' }}><I.truck /> Jadwal jemput rutin</h2>
        <p className="muted small" style={{ margin: '-6px 0 14px' }}>Paket {p.name}: {p.perWeek}× per minggu, pukul 09.00–11.00. Bisa diubah dari portal.</p>
        <div className="chips" role="group" aria-label="Hari jemput">{DAYS.map((d) => <button type="button" aria-pressed={order.pickupDays.includes(d)} key={d} className={`chip${order.pickupDays.includes(d) ? ' on' : ''}`} onClick={() => toggleDay(d)}>{DAYFULL[d]}</button>)}</div>
        <FieldError msg={errors.pickupDays} />
        {fp && <div className="ochip" style={{ marginTop: 16, background: 'var(--green-50)', color: 'var(--green-500)', padding: '10px 14px', fontSize: 13 }}><I.cal s={15} /> Jemput pertama: {fmtDate(fp, { full: true, year: true })} · 09.00–11.00</div>}
      </div>
      <Nav step={3} nextLabel="Lanjut: Ringkasan" onNext={next} />
    </>
  )
}

function S4() {
  const { order, set } = useOrder()
  const { errors, next } = useStepNav(4)
  const nav = useNavigate()
  const p = planById(order.planId)
  const fp = firstPickup(order.surveyDate, order.pickupDays)
  const rows = [
    ['Usaha', `${order.usaha}${order.nib ? ` · NIB ${order.nib}` : ''} · ${order.pic} · +62 ${order.wa}`, 2],
    ['Akun', order.email, 2],
    ['Outlet', `${order.alamat} · bongkar ${order.jam} · akses ${order.akses.toLowerCase()}`, 2],
    ['Paket', `${p.name} · ${p.perWeek}×/minggu · ${p.capacity > 1000 ? 'kontrak' : 'kapasitas ' + p.capacity + ' kg/bulan'}${p.bin ? ' · Kitchen Bin dipinjamkan' : ''}`, 1],
    ['Survei', `${fmtDate(order.surveyDate, { full: true, year: true })} · ${order.surveyTime}`, 3],
    ['Jemput', `${order.pickupDays.map((d) => DAYFULL[d]).join(' & ')} · 09.00–11.00 · mulai ${fmtDate(fp, { weekday: false })}`, 3],
    ['Tagihan', `${rupiah(p.price)}/bulan${order.trial ? ' setelah uji coba 30 hari' : ''}, dipotong Saldo Jelantah (maks 70%)`, 1],
  ]
  return (
    <>
      <Head step={4} title={<>Ringkasan &amp; <span className="serif">kontrak</span></>} sub="Periksa sekali lagi sebelum melanjutkan." />
      <dl className="panel-white review">
        {rows.map(([k, v, s]) => (
          <div key={k} className="review-row">
            <dt>{k}</dt><dd>{v}</dd><button type="button" className="link-btn" onClick={() => nav(`/daftar/${s}`)} aria-label={`Ubah ${k}`}>Ubah</button>
          </div>
        ))}
      </dl>
      <div className="panel-white" style={{ marginTop: 20, background: 'var(--green-50)' }}>
        <h2 className="panel-h">Syarat penting</h2>
        <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7, fontSize: 14.5 }}>
          <li>Kontrak minimum {p.contractMonths} bulan dihitung sejak uji coba selesai.</li>
          {p.bin && <li>Kitchen Bin tetap milik Lestari dan dikembalikan saat berhenti. Berhenti sebelum masa kontrak dikenai biaya sesuai sisa nilai perangkat.</li>}
          <li>Kelebihan volume di atas 20% kapasitas ditagih per kg.</li>
          <li>Skip atau tambah volume paling lambat H-1 pukul 12.00 WIB.</li>
          <li>Jika Lestari gagal menjemput, kredit SLA otomatis masuk tagihan berikutnya.</li>
          <li>Foto & data setoran hanya bisa dilihat akun bisnismu.</li>
        </ul>
      </div>
      <label className="check-row" style={{ marginTop: 22 }}>
        <input type="checkbox" checked={order.agree} aria-invalid={errors.agree ? 'true' : undefined} onChange={(e) => set({ agree: e.target.checked })} />
        Saya menyetujui Syarat Layanan &amp; Kebijakan Privasi Lestari
      </label>
      <FieldError msg={errors.agree} />
      <label className="check-row" style={{ marginTop: 12 }}>
        <input type="checkbox" checked={order.waReminder} onChange={(e) => set({ waReminder: e.target.checked })} />
        Kirim pengingat jadwal jemput via WhatsApp
      </label>
      <Nav step={4} nextLabel="Lanjut: Pembayaran" onNext={next} />
    </>
  )
}

function S5() {
  const { order, set } = useOrder()
  const { refresh } = useAuth()
  const nav = useNavigate()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const opts = [['qris', I.qr, 'QRIS', 'Scan dari aplikasi bank atau e-wallet apa pun'], ['va', I.bank, 'Virtual Account', 'Transfer dari bank pilihanmu, terverifikasi otomatis'], ['card', I.card, 'Kartu kredit / debit', 'Debit otomatis setiap bulan']]
  const submit = async () => {
    if (busy) return
    setBusy(true); setErr(null)
    try {
      const body = { ...order, kg: order.kg === '' ? 0 : Number(order.kg), liter: order.liter === '' ? 0 : Number(order.liter) }
      delete body.result
      const result = await api('/orders', { method: 'POST', body })
      set({ result, password: '' })
      await refresh()
      nav('/daftar/6', { replace: true })
    } catch (e) {
      const step = Math.min(...Object.keys(e.fields || {}).map((k) => FIELD_STEP[k] || 99))
      setErr({ message: e.message, step: step < 99 ? step : null })
    } finally { setBusy(false) }
  }
  return (
    <>
      <Head step={5} title={<>Metode <span className="serif">pembayaran</span></>} sub={order.trial ? 'Uji coba 30 hari: tidak ada tagihan hari ini. Pilih metode untuk tagihan pertama.' : 'Pilih metode untuk tagihan bulan pertama.'} />
      <div role="radiogroup" aria-label="Metode pembayaran" style={{ display: 'grid', gap: 16 }}>
        {opts.map(([id, Ic, t, d]) => (
          <button type="button" role="radio" aria-checked={order.pay === id} key={id} className={`opt${order.pay === id ? ' on' : ''}`} onClick={() => set({ pay: id })}>
            <span className="radio" />
            <span className="opt-ic" data-on={order.pay === id}><Ic /></span>
            <div style={{ textAlign: 'left' }}><div style={{ fontWeight: 600 }}>{t}</div><div className="muted small">{d}</div></div>
          </button>
        ))}
      </div>
      <label className="opt toggle-row" style={{ marginTop: 16, padding: '14px 18px' }}>
        <input type="checkbox" className="sr-only" checked={order.autoInvoice} onChange={(e) => set({ autoInvoice: e.target.checked })} />
        <span className={`toggle${order.autoInvoice ? ' on' : ''}`} aria-hidden="true" />
        <span style={{ fontSize: 14.5 }}>Kirim invoice otomatis ke {order.email || 'email akun'}</span>
      </label>
      <p className="muted" style={{ fontSize: 12.5, display: 'flex', gap: 8, alignItems: 'flex-start', marginTop: 16 }}><I.lock /> Tagihan diproses lewat payment gateway berlisensi. Lestari tidak menyimpan nomor kartumu. Tidak ada pembayaran yang dipotong hari ini.</p>
      {err && (
        <div className="form-error" role="alert" style={{ marginTop: 16 }}>
          <I.help s={16} /> <span>{err.message} {err.step && <button type="button" className="link-btn" onClick={() => nav(`/daftar/${err.step}`)}>Perbaiki di langkah {err.step}</button>}</span>
        </div>
      )}
      <Nav step={5} busy={busy} nextLabel={order.trial ? 'Konfirmasi & mulai uji coba' : 'Konfirmasi pesanan'} onNext={submit} />
    </>
  )
}

function S6() {
  const { order } = useOrder()
  const nav = useNavigate()
  const r = order.result
  if (!r) return <Navigate to="/daftar/1" replace />
  const steps = [
    ['Survei dapur', `${fmtDate(r.survey.date, { full: true, year: true })} · ${r.survey.time} · tim akan menghubungi via WhatsApp H-1`, 'cur'],
    ['Perangkat dipasang', 'Setelah survei · staf dapur mendapat panduan 10 menit', 'todo'],
    ['Jemput pertama', `${fmtDate(r.firstPickup, { full: true })} · 09.00–11.00`, 'todo'],
    ['Laporan pertama', 'Akhir bulan pertama · di Portal Mitra', 'todo'],
  ]
  // Data pesanan dibersihkan oleh Portal setelah terbuka (lihat Portal.jsx).
  const open = () => nav('/portal')
  return (
    <div className="done-wrap">
      <div className="done-mark">
        <div className="glow" /><div className="ring r1" /><div className="ring r2" />
        <div className="mark"><LogoSvg mark h={88} /></div>
        <span className="ok"><I.check /></span>
      </div>
      <h1 className="co-h1" tabIndex={-1} style={{ maxWidth: 600 }}>Selamat datang di Lestari, <span className="serif">{r.business}!</span></h1>
      <p className="muted" style={{ fontSize: 16.5, maxWidth: 520, marginTop: 14 }}>{r.trial ? `Uji coba 30 hari paket ${r.plan} sudah terdaftar.` : `Paket ${r.plan} sudah terdaftar.`} Akun Portal Mitra aktif dengan email {r.email}.</p>
      <div className="panel-white" style={{ textAlign: 'left', width: '100%', maxWidth: 490, marginTop: 28 }}>
        <h2 className="panel-h">Langkah berikutnya</h2>
        <div className="timeline">
          {steps.map(([t, d, s]) => (
            <div className="tl" key={t}>
              <span className={`b ${s}`} />
              <div><div style={{ fontWeight: 600, fontSize: 14, color: s === 'todo' ? 'var(--n700)' : 'inherit' }}>{t}</div><div className="muted" style={{ fontSize: 12.5 }}>{d}</div></div>
            </div>
          ))}
        </div>
      </div>
      <div className="no-print" style={{ display: 'flex', gap: 12, marginTop: 24, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button className="btn btn-green" style={{ height: 52, padding: '0 50px' }} onClick={open}>Buka Portal Mitra</button>
        <button className="btn btn-outline" style={{ height: 52, padding: '0 36px' }} onClick={() => window.print()}>Simpan ringkasan (PDF)</button>
      </div>
    </div>
  )
}

export default function Checkout() {
  const { step: s } = useParams()
  const step = Number(s)
  const { order } = useOrder()
  useDocTitle(`Daftar · ${STEPS[step - 1] || ''}`)
  const main = useRef(null)
  useEffect(() => { window.scrollTo(0, 0); main.current?.querySelector('.co-h1')?.focus({ preventScroll: true }) }, [step])
  // Tidak bisa melompat ke langkah berikutnya sebelum langkah sebelumnya valid.
  const blocked = useMemo(() => {
    if (step === 6) return null
    for (let k = 2; k < step; k++) if (Object.keys(validate(k, order)).length) return k
    return null
  }, [step, order])
  if (!(step >= 1 && step <= 6)) return <Navigate to="/daftar/1" replace />
  if (blocked) return <Navigate to={`/daftar/${blocked}`} replace />
  const Body = [S1, S2, S3, S4, S5, S6][step - 1]
  return (
    <div style={{ minHeight: '100vh' }}>
      <Top step={step} />
      <main id="main" ref={main} className={`co-main${step === 6 ? ' single' : ''}`}>
        <div><Body /></div>
        {step < 6 && <Summary step={step} />}
      </main>
    </div>
  )
}
