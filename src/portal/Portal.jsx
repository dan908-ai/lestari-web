import { useEffect, useState } from 'react'
import { NavLink, Link, Routes, Route, useNavigate, useSearchParams, Navigate } from 'react-router-dom'
import { Logo } from '../components/Site.jsx'
import { I } from '../components/Icons.jsx'
import { rupiah, useOrder } from '../store.jsx'
import { api } from '../lib/api.js'
import { useApi, useAuth, useToast, useDocTitle, fmtDate, fmtDeadline } from '../lib/hooks.jsx'
import { Modal } from '../components/Modal.jsx'

const menu = [
  ['Beranda', '', I.home],
  ['Waste Intelligence', 'waste', I.chart],
  ['Jadwal Jemput', 'jadwal', I.cal],
  ['Jelantah', 'jelantah', I.drop],
  ['Laporan', 'laporan', I.file],
  ['Tagihan & Paket', 'tagihan', I.receipt],
  ['Outlet & Perangkat', 'outlet', I.store],
  ['Tim & Akses', 'tim', I.users],
]
const COLS = ['#063527', '#a5c162', '#cef17b', '#9a9a9a']
const CATS = ['Sisa piring', 'Masakan berlebih', 'Bahan rusak', 'Lainnya']

/* ---------------- Komponen umum ---------------- */
const Skel = ({ h = 120, r = 24 }) => <div className="skeleton" style={{ height: h, borderRadius: r }} />
function Loading({ rows = 3 }) {
  return <div style={{ display: 'grid', gap: 20 }} aria-busy="true" aria-label="Memuat data"><Skel h={70} /><div className="kpis">{[0, 1, 2, 3].map((i) => <Skel key={i} h={120} r={22} />)}</div>{Array.from({ length: rows - 1 }).map((_, i) => <Skel key={i} h={240} />)}</div>
}
function ErrorState({ error, onRetry }) {
  return (
    <div className="pcard empty" role="alert">
      <span className="ic-box warn"><I.help s={22} /></span>
      <div className="ptitle" style={{ fontSize: 22 }}>Data belum bisa dimuat</div>
      <p className="muted" style={{ maxWidth: 420 }}>{error.message}</p>
      <button className="btn btn-green" onClick={onRetry}>Coba lagi</button>
    </div>
  )
}
function Page({ title, sub, actions, children }) {
  return (
    <>
      <div className="phead">
        <div><h1 className="ptitle">{title}</h1>{sub && <div className="muted small">{sub}</div>}</div>
        {actions && <div className="phead-actions">{actions}</div>}
      </div>
      {children}
    </>
  )
}
const Legend = () => (
  <div className="legend">
    {CATS.map((l, i) => <span key={l}><span className="dot" style={{ color: COLS[i] }} /> {l}</span>)}
  </div>
)
function StackBars({ data, labels, height = 180, barW = 40, gap = 8, unit = 'kg' }) {
  const max = Math.max(1, ...data.map((d) => d.reduce((a, b) => a + b, 0))) * 1.1
  return (
    <div className="bars" style={{ height, gap, marginBottom: labels ? 30 : 0 }} role="img" aria-label={`Grafik batang food waste per kategori, ${data.length} periode`}>
      {[0.25, 0.5, 0.75].map((f) => <div key={f} className="gridline" style={{ bottom: `${f * 100}%` }} />)}
      {data.map((d, i) => {
        const sum = d.reduce((a, b) => a + b, 0)
        return (
          <div key={i} className="bar-col" style={{ flex: barW ? 'none' : 1 }} title={`${labels?.[i] ?? ''} ${Math.round(sum * 10) / 10} ${unit}`}>
            <div className="bar" style={{ width: barW || '100%', height: `${(sum / max) * 100}%` }}>
              {d.map((v, j) => <div key={j} style={{ height: `${sum ? (v / sum) * 100 : 0}%`, background: COLS[j] }} />)}
            </div>
            {labels && <div className="bar-lbl">{labels[i]}</div>}
          </div>
        )
      })}
    </div>
  )
}
const Grade = ({ g }) => <span className={`grade${g === 'B' ? ' b' : g === 'C' ? ' c' : ''}`}><i>{g}</i>Grade {g}</span>

/* ---------------- Layout ---------------- */
export default function Portal() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const { order, reset } = useOrder()
  // Pendaftaran selesai: bersihkan data checkout yang tersimpan di sesi browser.
  useEffect(() => { if (order.result) reset() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const b = user.business
  const initials = (b?.name || user.name).split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  const out = () => logout() // RequireAuth mengarahkan ke /masuk setelah sesi dicabut
  return (
    <div className="portal">
      <aside className={`side${open ? ' open' : ''}`}>
        <div className="side-top">
          <Link to="/" aria-label="Beranda Lestari"><Logo h={36} /></Link>
          <button className="burger side-burger" aria-label="Buka menu" aria-expanded={open} onClick={() => setOpen(!open)}><I.menu /></button>
        </div>
        <div className="menu-lbl">MENU</div>
        <nav aria-label="Menu portal" onClick={() => setOpen(false)}>
          {menu.map(([l, to, Ic]) => <NavLink key={l} to={to ? `/portal/${to}` : '/portal'} end={!to}><Ic /> <span>{l}</span></NavLink>)}
        </nav>
        <div className="help">
          <nav>
            <a href="mailto:halo@lestari.id?subject=Bantuan%20Portal%20Mitra"><I.help /> Bantuan</a>
            <button type="button" onClick={out}><I.logout /> Keluar</button>
          </nav>
          <div className="acct"><span className="avatar" aria-hidden="true">{initials}</span><div style={{ minWidth: 0 }}><div className="truncate" style={{ fontWeight: 600, fontSize: 13.5 }}>{b?.name}</div><div className="muted truncate" style={{ fontSize: 11.5 }}>{user.name} · Paket {b?.planName}</div></div></div>
        </div>
      </aside>
      <div style={{ minWidth: 0 }}>
        {user.isDemo && <div className="demo-bar"><I.sparkle s={15} /> Kamu sedang melihat <b>akun demo</b> dengan data contoh. Perubahan disetel ulang berkala. <Link to="/daftar/1">Daftar survei gratis</Link></div>}
        <main id="main" className="pmain">
          <Routes>
            <Route index element={<Beranda />} />
            <Route path="waste" element={<Waste />} />
            <Route path="jadwal" element={<Jadwal />} />
            <Route path="jelantah" element={<Jelantah />} />
            <Route path="laporan" element={<Laporan />} />
            <Route path="tagihan" element={<Tagihan />} />
            <Route path="outlet" element={<Outlet />} />
            <Route path="tim" element={<Tim />} />
            <Route path="*" element={<Navigate to="/portal" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

/* ---------------- Beranda ---------------- */
function greeting() {
  const h = (new Date().getUTCHours() + 7) % 24
  return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'
}

function Beranda() {
  useDocTitle('Portal Mitra')
  const { data: d, error, reload } = useApi('/portal/overview')
  const nav = useNavigate()
  const [hideOnb, setHideOnb] = useState(() => { try { return localStorage.getItem('lestari-onb-hidden') === '1' } catch { return false } })
  if (error && !d) return <ErrorState error={error} onRetry={reload} />
  if (!d) return <Loading />
  const doneCount = d.onboarding.filter((o) => o.done).length
  const hasData = d.weeks.some((w) => w.values.some((v) => v > 0))
  const np = d.nextPickup
  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="greet">
        <img src="/img/hero-960.webp" alt="" />
        <div><h1 style={{ fontSize: 26, fontWeight: 500 }}>{greeting()}, <span className="serif">{d.name.split(' ')[0]}</span></h1><div className="small" style={{ opacity: .9 }}>{d.business} · Paket {d.plan.name}{d.trial ? ` · uji coba s.d. ${fmtDate(d.trial.ends, { weekday: false })}` : ''}</div></div>
        <div className="greet-actions">
          <button className="btn" style={{ background: '#fff', color: 'var(--green-950)', height: 42 }} onClick={() => nav('/portal/laporan')}>Unduh laporan</button>
          <button className="btn btn-lime" style={{ height: 42 }} onClick={() => nav('/portal/jadwal')}>Atur jadwal</button>
        </div>
      </div>
      {(!hideOnb || doneCount < 4) && (
        <div className="onboard">
          <div><div style={{ fontWeight: 600 }}>Mulai dengan Lestari · {doneCount} dari 4 selesai</div><div className="bar"><i style={{ width: `${doneCount * 25}%` }} /></div></div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {d.onboarding.map((o) => o.key === 'team' && !o.done
              ? <button key={o.key} className="ochip ochip-cta" onClick={() => nav('/portal/tim')}><I.plus s={13} /> Undang tim</button>
              : <span key={o.key} className={`ochip${o.done ? '' : ' todo'}`}>{o.done ? <I.check s={13} /> : <I.cal s={13} />} {o.key === 'survey' && !o.done && o.date ? `Survei ${fmtDate(o.date)} · ${o.time}` : o.label}</span>)}
            {doneCount === 4 && <button className="icon-plain" onClick={() => { setHideOnb(true); try { localStorage.setItem('lestari-onb-hidden', '1') } catch { /* */ } }} aria-label="Sembunyikan panduan"><I.x /></button>}
          </div>
        </div>
      )}
      <div className="kpis">
        <div className="kpi"><div className="muted small">Food waste · 30 hari</div><div className="v">{d.kpi.wasteKg} kg</div>{d.kpi.wasteChange != null ? <div className={`s${d.kpi.wasteChange > 0 ? ' up' : ''}`}>{d.kpi.wasteChange <= 0 ? <I.arrowDown s={11} /> : <I.arrowUp s={11} />} {Math.abs(d.kpi.wasteChange)}% dari 30 hari sebelumnya</div> : <div className="muted" style={{ fontSize: 12 }}>Mulai tercatat setelah perangkat aktif</div>}</div>
        <div className="kpi"><div className="muted small">Jelantah dijemput · 30 hari</div><div className="v">{d.kpi.oilLiter} L</div><div className="s">{d.kpi.oilGradeA != null ? `${d.kpi.oilGradeA}% grade A` : 'Belum ada setoran'}</div></div>
        <div className="kpi"><div className="muted small">Saldo jelantah</div><div className="v">{rupiah(d.kpi.saldo)}</div><div className="s">Memotong tagihan berikutnya</div></div>
        <div className="kpi">
          {d.kpi.invoice
            ? <><div className="muted small">Tagihan menunggu</div><div className="v">{rupiah(d.kpi.invoice.total)}</div><Link className="s link" to="/portal/tagihan">Jatuh tempo {fmtDate(d.kpi.invoice.due, { weekday: false })} · bayar</Link></>
            : <><div className="muted small">Perkiraan tagihan berikutnya</div><div className="v">{rupiah(d.kpi.nextBill)}</div><div className="muted" style={{ fontSize: 12 }}>{d.trial ? `Terbit setelah uji coba (${fmtDate(d.trial.ends, { weekday: false })})` : `${rupiah(d.plan.price)} − saldo`}</div></>}
        </div>
      </div>
      <div className="p-grid" style={{ gridTemplateColumns: '1.5fr 1fr' }}>
        <div className="pcard">
          <div className="card-head">
            <div><h2 className="h3">Sumber limbah per minggu</h2><div className="muted small">Dicatat Kitchen Bin · kg · 4 minggu terakhir</div></div>
            <Link to="/portal/waste" className="link-strong">Buka Waste Intelligence <I.arrowR s={14} /></Link>
          </div>
          {hasData ? (
            <>
              <StackBars data={d.weeks.map((w) => w.values)} labels={d.weeks.map((w) => `${fmtDate(w.from, { weekday: false })}–${fmtDate(w.to, { weekday: false })}`)} height={190} barW={56} />
              <Legend />
              {d.insight && <div className="insight"><I.sparkle /> <span><b>{d.insight.title}.</b> {d.insight.detail}</span></div>}
            </>
          ) : (
            <div className="empty-inline"><I.chart s={28} /><div><b>Belum ada data timbangan</b><p className="muted small">Grafik muncul otomatis setelah Kitchen Bin dipasang saat survei.</p></div></div>
          )}
        </div>
        <div style={{ display: 'grid', gap: 20, alignContent: 'start' }}>
          <div className="pcard dark">
            <div className="eyebrow-ic"><I.truck /> Jemput berikutnya</div>
            {np ? (
              <>
                <div style={{ fontSize: 26, fontWeight: 500, margin: '10px 0' }}>{fmtDate(np.date, { full: true })}</div>
                <div className="small" style={{ opacity: .9 }}>09.00–11.00 · {np.kind === 'fw+oil' ? 'food waste + jelantah' : 'food waste'}{np.extraKg ? ` · +${np.extraKg} kg` : ''}</div>
                <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
                  <button className="btn btn-outline-lime btn-sm" style={{ flex: 1, height: 42 }} disabled={!np.canChange} onClick={() => nav(`/portal/jadwal?skip=${np.id}`)}>Skip</button>
                  <button className="btn btn-lime btn-sm" style={{ flex: 1, height: 42 }} disabled={!np.canChange} onClick={() => nav(`/portal/jadwal?volume=${np.id}`)}>Tambah volume</button>
                </div>
                <div style={{ fontSize: 12, marginTop: 14, opacity: .85 }}>{np.canChange ? `Bisa diubah s.d. ${fmtDeadline(np.deadline)}` : 'Batas perubahan sudah lewat. Hubungi halo@lestari.id bila mendesak.'}</div>
              </>
            ) : <p className="small" style={{ marginTop: 10, opacity: .9 }}>Jadwal jemput muncul setelah survei terjadwal.</p>}
          </div>
          <div className="pcard">
            <h2 className="h3" style={{ marginBottom: 12 }}>Dampak 30 hari</h2>
            {[[I.scale, 'Dialihkan dari TPA', `${d.impact.divertedKg} kg`], [I.drop, 'Jelantah ke biodiesel', `${d.impact.oilLiter} L`]].map(([Ic, l, v]) => (
              <div key={l} className="impact-row"><span style={{ color: 'var(--green-500)' }}><Ic s={16} /></span>{l}<b>{v}</b></div>
            ))}
            <div className="muted" style={{ fontSize: 11.5, marginTop: 6 }}>Berat dari timbangan saat serah terima. Estimasi CO₂e ada di laporan bulanan.</div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- Waste Intelligence ---------------- */
function Waste() {
  useDocTitle('Waste Intelligence')
  const [range, setRange] = useState(30)
  const { data: d, error, loading, reload } = useApi(`/portal/waste?range=${range}`)
  const ranges = [[7, '7 hari'], [30, '30 hari'], [90, '3 bulan']]
  return (
    <Page title={<>Waste <span className="serif">Intelligence</span></>} sub="Dari mana sisa dapurmu berasal, dan apa yang bisa dihemat."
      actions={<div className="seg sm" role="tablist" aria-label="Rentang waktu">{ranges.map(([v, l]) => <button key={v} role="tab" aria-selected={range === v} className={range === v ? 'on' : ''} onClick={() => setRange(v)}>{l}</button>)}</div>}>
      {error && !d ? <ErrorState error={error} onRetry={reload} /> : !d ? <Loading rows={2} /> : d.total === 0 ? (
        <div className="pcard empty"><span className="ic-box"><I.chart s={22} /></span><div className="ptitle" style={{ fontSize: 22 }}>Belum ada data timbangan</div><p className="muted" style={{ maxWidth: 440 }}>Setelah Kitchen Bin terpasang, setiap setoran ditimbang dan dikategorikan otomatis. Rekomendasi pertama muncul setelah 7 hari data.</p></div>
      ) : (
        <div style={{ opacity: loading ? .6 : 1, transition: 'opacity .2s' }}>
          <div className="p-grid" style={{ gridTemplateColumns: '1.6fr 1fr' }}>
            <div className="pcard">
              <div className="card-head"><h2 className="h3">Food waste harian · {d.total} kg</h2>{d.change != null && <span className={`badge ${d.change <= 0 ? 'badge-ok' : 'badge-warn'}`}>{d.change <= 0 ? '−' : '+'}{Math.abs(d.change)}% vs periode sebelumnya</span>}</div>
              <StackBars data={d.daily.map((x) => x.values)} height={190} barW={0} gap={d.range > 30 ? 1 : 3} />
              <div className="axis"><span>{fmtDate(d.daily[0].date, { weekday: false })}</span><span>{fmtDate(d.daily[Math.floor(d.daily.length / 2)].date, { weekday: false })}</span><span>Hari ini</span></div>
              <Legend />
            </div>
            <div className="pcard">
              <h2 className="h3" style={{ marginBottom: 16 }}>Komposisi</h2>
              {d.composition.map((c, i) => (
                <div key={c.category} style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}><b style={{ fontWeight: 600 }}>{c.category}</b><span className="muted small">{c.pct}% · {c.kg} kg</span></div>
                  <div className="meter"><i style={{ width: `${c.pct}%`, background: COLS[i] }} /></div>
                </div>
              ))}
            </div>
          </div>
          <div className="p-grid" style={{ gridTemplateColumns: '1fr 1.4fr', marginTop: 20 }}>
            <div className="pcard">
              <h2 className="h3" style={{ marginBottom: 14 }}>Kapan paling banyak terbuang</h2>
              <div className="heat" style={{ gridTemplateColumns: `36px repeat(${d.heatHours.length}, 1fr)` }}>
                <span />{d.heatHours.map((h) => <span key={h} className="hh">{h}</span>)}
                {d.heatDays.map((day, di) => [<span key={day}>{day}</span>, ...d.heatHours.map((h, hi) => <span key={day + h} className="hc" title={`${day} ${h}.00`} style={{ background: `rgba(8,71,52,${0.06 + d.heat[di][hi] * 0.94})` }} />)])}
              </div>
              <p className="muted small" style={{ marginTop: 14 }}>Semakin gelap, semakin banyak kg yang dibuang pada blok 2 jam tersebut.</p>
            </div>
            <div className="pcard">
              <h2 className="h3" style={{ marginBottom: 14 }}>Rekomendasi dari datamu</h2>
              {d.insights.length ? (
                <div style={{ display: 'grid', gap: 12 }}>
                  {d.insights.map((r) => (
                    <div key={r.title} className="rec-item">
                      <span className="ic-box sm lime"><I.sparkle s={15} /></span>
                      <div><div style={{ fontWeight: 600, fontSize: 14 }}>{r.title}</div><div className="muted small">{r.detail}</div><div className="rec-impact">{r.impact}</div></div>
                    </div>
                  ))}
                </div>
              ) : <p className="muted small">Belum ada pola yang menonjol di rentang ini. Coba rentang 30 hari.</p>}
            </div>
          </div>
        </div>
      )}
    </Page>
  )
}

/* ---------------- Jadwal ---------------- */
function Jadwal() {
  useDocTitle('Jadwal Jemput')
  const toast = useToast()
  const { data: d, error, reload } = useApi('/portal/pickups')
  const [params, setParams] = useSearchParams()
  const [busy, setBusy] = useState(false)
  const [reason, setReason] = useState('Tutup sementara')
  const [extra, setExtra] = useState(20)
  const skipId = params.get('skip'), volId = params.get('volume')
  const close = () => setParams({}, { replace: true })
  const act = async (fn, msg) => {
    setBusy(true)
    try { await fn(); toast(msg); close(); reload() } catch (e) { toast(e.message, 'err') } finally { setBusy(false) }
  }
  if (error && !d) return <ErrorState error={error} onRetry={reload} />
  if (!d) return <Loading rows={2} />
  const upcoming = d.items.filter((p) => p.date >= d.today && p.status !== 'done').slice(0, 6)
  const history = d.items.filter((p) => p.date < d.today || p.status === 'done').reverse().slice(0, 8)
  const target = d.items.find((p) => p.id === (skipId || volId))
  // Kalender: bulan berjalan
  const [y, m] = d.today.split('-').map(Number)
  const first = `${d.today.slice(0, 7)}-01`
  const lead = (new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7
  const nDays = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const byDate = Object.fromEntries(d.items.filter((p) => !p.isExtra).map((p) => [p.date, p]))
  const monthName = fmtDate(first, { weekday: false, full: true, year: true }).replace(/^1 /, '')
  return (
    <Page title={<>Jadwal <span className="serif">jemput</span></>} sub={`${d.days.join(' & ')} · ${d.window} · ubah atau lewati paling lambat H-1 pukul 12.00 WIB`}
      actions={<button className="btn btn-outline" disabled={busy || d.extraRequested} onClick={() => act(() => api('/portal/requests', { method: 'POST', body: { type: 'extra_pickup' } }), 'Permintaan jemput tambahan terkirim. Tim menghubungimu via WhatsApp.')}>{d.extraRequested ? 'Jemput tambahan diproses' : 'Minta jemput tambahan'}</button>}>
      <div className="p-grid" style={{ gridTemplateColumns: '1.6fr 1fr', alignItems: 'start' }}>
        <div className="pcard">
          <div className="card-head"><h2 className="h3">{monthName}</h2>
            <div className="legend" style={{ marginTop: 0 }}>
              <span><span className="dot" style={{ color: 'var(--green-500)' }} /> Terjadwal</span><span><span className="dot" style={{ color: 'var(--ok)' }} /> Selesai</span><span><span className="dot" style={{ color: 'var(--n600)' }} /> Dilewati</span>
            </div>
          </div>
          <div className="cal month">
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((h) => <div className="h" key={h}>{h}</div>)}
            {Array.from({ length: lead }).map((_, i) => <div key={'b' + i} />)}
            {Array.from({ length: nDays }).map((_, i) => {
              const date = `${d.today.slice(0, 7)}-${String(i + 1).padStart(2, '0')}`
              const p = byDate[date]
              return (
                <div key={date} className={`mday${date === d.today ? ' today' : ''}`}>
                  {i + 1}
                  <div>
                    {p?.status === 'done' && <span className="badge badge-ok">Selesai</span>}
                    {p?.status === 'skipped' && <span className="badge badge-grey">Dilewati</span>}
                    {p?.status === 'scheduled' && <span className="badge badge-dark">09.00{p.extraKg ? ' +' : ''}</span>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        <div style={{ display: 'grid', gap: 14 }}>
          <h2 className="h3">Jemputan mendatang</h2>
          {upcoming.length === 0 && <div className="pcard muted small">Belum ada jadwal mendatang.</div>}
          {upcoming.map((p, i) => {
            const sk = p.status === 'skipped'
            return (
              <div key={p.id} className={`pcard pickup${i === 0 && !sk ? ' first' : ''}${sk ? ' skipped' : ''}`}>
                <div style={{ display: 'flex', gap: 10 }}><I.truck /><div><div style={{ fontWeight: 600 }}>{fmtDate(p.date, { full: true })}{sk && ' · dilewati'}</div><div className="muted small">09.00–11.00 · {p.kind === 'fw+oil' ? 'food waste + jelantah' : 'food waste'}{p.extraKg ? ` · +${p.extraKg} kg` : ''}</div></div></div>
                {p.canChange ? (!sk ? (
                  <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                    <button className="btn btn-outline btn-sm" style={{ flex: 1, height: 40 }} onClick={() => setParams({ skip: p.id })}>Skip</button>
                    <button className="btn btn-ghost btn-sm" style={{ flex: 1, height: 40 }} onClick={() => setParams({ volume: p.id })}>Tambah volume</button>
                  </div>
                ) : <button className="btn btn-ghost btn-sm" style={{ marginTop: 10, paddingLeft: 0 }} disabled={busy} onClick={() => act(() => api(`/portal/pickups/${p.id}/unskip`, { method: 'POST' }), `Jemput ${fmtDate(p.date)} dijadwalkan lagi`)}>Batalkan skip</button>)
                  : <div className="muted" style={{ fontSize: 12, marginTop: 10 }}>Batas perubahan sudah lewat</div>}
              </div>
            )
          })}
          <div className="pcard" style={{ padding: 18 }}>
            <h2 className="h3" style={{ fontSize: 15.5, marginBottom: 12 }}>Riwayat &amp; bukti serah terima</h2>
            {history.length === 0 && <p className="muted small">Riwayat muncul setelah jemput pertama.</p>}
            {history.map((p) => (
              <div key={p.id} className="hist-row">
                <div><div style={{ fontWeight: 600, fontSize: 14 }}>{fmtDate(p.date)}</div><div className="muted" style={{ fontSize: 12 }}>{p.status === 'skipped' ? `Dilewati · ${p.skipReason || 'oleh outlet'}` : p.status === 'done' ? `${p.kg} kg${p.liter ? ` · ${p.liter} L jelantah` : ''}${p.driver ? ` · ${p.driver}` : ''}` : 'Terlewat'}</div></div>
                {p.grade && <Grade g={p.grade} />}
              </div>
            ))}
          </div>
        </div>
      </div>
      {target && skipId && (
        <Modal onClose={close} title={`Lewati jemput ${fmtDate(target.date, { full: true })}?`} icon={<I.cal />} tone="warn">
          <p className="muted" style={{ fontSize: 14.5 }}>Harga paket tidak berubah. Kapasitas yang tidak terpakai dibawa ke jemputan berikutnya di bulan yang sama.</p>
          <div style={{ fontWeight: 600, fontSize: 13, margin: '18px 0 8px' }} id="reason-lbl">Alasan</div>
          <div className="chips" role="radiogroup" aria-labelledby="reason-lbl">{['Tutup sementara', 'Volume sedikit', 'Lainnya'].map((r) => <button type="button" role="radio" aria-checked={reason === r} key={r} className={`chip${reason === r ? ' on' : ''}`} onClick={() => setReason(r)}>{r}</button>)}</div>
          <div className="note-grey"><I.help s={15} /> Batas perubahan: {fmtDeadline(target.deadline)}.</div>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={close}>Batal</button>
            <button className="btn btn-green" disabled={busy} onClick={() => act(() => api(`/portal/pickups/${target.id}/skip`, { method: 'POST', body: { reason } }), `Jemput ${fmtDate(target.date)} dilewati`)}>{busy ? <span className="spinner sm" /> : 'Ya, lewati'}</button>
          </div>
        </Modal>
      )}
      {target && volId && (
        <Modal onClose={close} title={`Tambah volume ${fmtDate(target.date, { full: true })}`} icon={<I.scale />}>
          <p className="muted" style={{ fontSize: 14.5 }}>Driver membawa kapasitas tambahan. Kelebihan di atas 20% kapasitas paket ditagih per kg di invoice berikutnya.</p>
          <div style={{ fontWeight: 600, fontSize: 13, margin: '18px 0 8px' }}>Perkiraan tambahan</div>
          <div className="chips">{[10, 20, 50, 100].map((v) => <button type="button" aria-pressed={extra === v} key={v} className={`chip${extra === v ? ' on' : ''}`} onClick={() => setExtra(v)}>+{v} kg</button>)}</div>
          {target.extraKg > 0 && <p className="hint" style={{ marginTop: 10 }}>Sudah ditambah {target.extraKg} kg sebelumnya.</p>}
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={close}>Batal</button>
            <button className="btn btn-green" disabled={busy} onClick={() => act(() => api(`/portal/pickups/${target.id}/volume`, { method: 'POST', body: { extraKg: extra } }), `Volume ${fmtDate(target.date)} ditambah ${extra} kg`)}>{busy ? <span className="spinner sm" /> : 'Simpan'}</button>
          </div>
        </Modal>
      )}
    </Page>
  )
}

/* ---------------- Jelantah ---------------- */
function Jelantah() {
  useDocTitle('Jelantah')
  const toast = useToast()
  const { data: d, error, reload } = useApi('/portal/oil')
  const [sel, setSel] = useState(null)
  const [busy, setBusy] = useState(false)
  if (error && !d) return <ErrorState error={error} onRetry={reload} />
  if (!d) return <Loading rows={2} />
  const cur = d.deposits.find((x) => x.id === sel) || d.deposits[0]
  const toggleAuto = async () => {
    setBusy(true)
    try { await api('/portal/settings', { method: 'PATCH', body: { autoDeduct: !d.autoDeduct } }); toast(!d.autoDeduct ? 'Saldo otomatis memotong tagihan' : 'Potong tagihan otomatis dimatikan'); reload() } catch (e) { toast(e.message, 'err') } finally { setBusy(false) }
  }
  const withdraw = async () => {
    setBusy(true)
    try { await api('/portal/requests', { method: 'POST', body: { type: 'withdraw' } }); toast('Permintaan pencairan terkirim. Diproses maks 3 hari kerja.'); reload() } catch (e) { toast(e.message, 'err') } finally { setBusy(false) }
  }
  return (
    <Page title={<span className="serif">Jelantah</span>} sub="Saldo, harga acuan, dan jejak setiap liter sampai ke pengolah."
      actions={<button className="btn btn-outline" disabled={busy || d.withdrawRequested} onClick={withdraw}>{d.withdrawRequested ? 'Pencairan diproses' : 'Cairkan saldo'}</button>}>
      <div className="kpis">
        <div className="kpi"><div className="muted small">Saldo jelantah</div><div className="v">{rupiah(d.saldo)}</div><div className="s">{d.autoDeduct ? 'Memotong tagihan berikutnya' : 'Disimpan, tidak memotong tagihan'}</div></div>
        <div className="kpi"><div className="muted small">Liter · 30 hari</div><div className="v">{d.thisMonth} L</div><div className={`s${d.change < 0 ? ' up' : ''}`}>{d.change >= 0 ? <I.arrowUp s={11} /> : <I.arrowDown s={11} />} {Math.abs(d.change)} L dari 30 hari sebelumnya</div></div>
        <div className="kpi"><div className="muted small">Kualitas</div><div className="v">{d.gradeA != null ? `${d.gradeA}% A` : '—'}</div><div className="s">Dari 30 setoran terakhir</div></div>
        <div className="kpi"><div className="muted small">Harga acuan A</div><div className="v">{rupiah(d.prices[0].price)}/L</div><div className="muted" style={{ fontSize: 12 }}>Dikunci saat setoran diterima</div></div>
      </div>
      <div className="p-grid" style={{ gridTemplateColumns: '1.6fr 1fr', marginTop: 20, alignItems: 'start' }}>
        <div className="pcard flush">
          <h2 className="h3" style={{ padding: 24 }}>Riwayat setoran</h2>
          {d.deposits.length === 0 ? <p className="muted small" style={{ padding: '0 24px 24px' }}>Belum ada setoran. Jelantah dijemput bersama food waste sesuai jadwal.</p> : (
            <div className="table-wrap">
              <table className="table">
                <caption className="sr-only">Riwayat setoran jelantah. Pilih baris untuk melihat jejak batch.</caption>
                <thead><tr><th scope="col">Tanggal</th><th scope="col">Liter</th><th scope="col">Grade</th><th scope="col">Harga/L</th><th scope="col">Nilai</th><th scope="col">Batch</th></tr></thead>
                <tbody>
                  {d.deposits.map((r) => (
                    <tr key={r.id} className={r.id === cur?.id ? 'sel' : ''} onClick={() => setSel(r.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setSel(r.id))} tabIndex={0} aria-selected={r.id === cur?.id}>
                      <td>{fmtDate(r.date, { weekday: false })}</td><td>{r.liter} L</td><td><Grade g={r.grade} /></td><td>{rupiah(r.price)}</td><td>{rupiah(r.value)}</td><td>{r.batch}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div style={{ display: 'grid', gap: 20 }}>
          {cur && (
            <div className="pcard">
              <h2 className="h3" style={{ marginBottom: 16 }}>Jejak batch {cur.batch}</h2>
              <div className="timeline">
                {cur.trail.map((s, i) => {
                  const firstTodo = cur.trail.findIndex((x) => !x.done)
                  return <div className="tl" key={s.t}><span className={`b ${s.done ? '' : i === firstTodo ? 'cur' : 'todo'}`} /><div><div style={{ fontWeight: 600, fontSize: 14 }}>{s.t}</div><div className="muted" style={{ fontSize: 12 }}>{s.d}</div></div></div>
                })}
              </div>
            </div>
          )}
          <div className="pcard">
            <h2 className="h3">Harga acuan per grade</h2>
            <div className="muted small" style={{ margin: '6px 0 14px' }}>Dikunci saat setoran diterima di hub</div>
            {[['A', 'Bersih, kadar air rendah'], ['B', 'Sedikit endapan'], ['C', 'Banyak endapan / air']].map(([g, desc], i) => (
              <div key={g} className="price-row"><Grade g={g} /><div><div style={{ fontWeight: 700, fontSize: 14 }}>{rupiah(d.prices[i].price)}/L</div><div className="muted" style={{ fontSize: 11.5 }}>{desc}</div></div></div>
            ))}
          </div>
          <label className="onboard toggle-row" style={{ background: 'var(--green-50)' }}>
            <input type="checkbox" className="sr-only" checked={d.autoDeduct} disabled={busy} onChange={toggleAuto} />
            <span className={`toggle${d.autoDeduct ? ' on' : ''}`} aria-hidden="true" />
            <b style={{ fontSize: 14, fontWeight: 600 }}>Potong tagihan otomatis (maks 70%)</b>
          </label>
        </div>
      </div>
    </Page>
  )
}

/* ---------------- Laporan ---------------- */
function Laporan() {
  useDocTitle('Laporan')
  const [range, setRange] = useState(30)
  const { data: d, error, reload } = useApi(`/portal/waste?range=${range}`)
  return (
    <Page title={<span className="serif">Laporan</span>} sub="Ringkasan untuk tim dapur, manajemen, dan laporan keberlanjutan.">
      <div className="p-grid" style={{ gridTemplateColumns: '1fr 1fr', alignItems: 'start' }}>
        <div className="pcard">
          <h2 className="h3">Ekspor data timbangan</h2>
          <p className="muted small" style={{ margin: '6px 0 16px' }}>File CSV berisi waktu, kategori, dan berat setiap setoran. Bisa dibuka di Excel atau Google Sheets.</p>
          <div className="chips" style={{ marginBottom: 18 }}>{[[7, '7 hari'], [30, '30 hari'], [90, '90 hari']].map(([v, l]) => <button key={v} type="button" aria-pressed={range === v} className={`chip${range === v ? ' on' : ''}`} onClick={() => setRange(v)}>{l}</button>)}</div>
          <a className="btn btn-green" href={`/api/portal/report.csv?range=${range}`} download><I.file s={16} /> Unduh CSV · {range} hari</a>
        </div>
        <div className="pcard">
          <h2 className="h3" style={{ marginBottom: 12 }}>Ringkasan {range} hari</h2>
          {error && !d ? <ErrorState error={error} onRetry={reload} /> : !d ? <Skel h={160} /> : (
            <>
              <div className="sum-row"><span className="muted">Total food waste tercatat</span><b>{d.total} kg</b></div>
              {d.composition.map((c) => <div className="sum-row" key={c.category}><span className="muted">{c.category}</span><b>{c.kg} kg · {c.pct}%</b></div>)}
              <div className="sum-row"><span className="muted">Dibanding periode sebelumnya</span><b>{d.change == null ? '—' : `${d.change > 0 ? '+' : ''}${d.change}%`}</b></div>
              <button className="btn btn-outline btn-sm" style={{ marginTop: 14 }} onClick={() => window.print()}>Cetak / simpan PDF</button>
            </>
          )}
        </div>
      </div>
      <div className="note-grey" style={{ marginTop: 20 }}><I.sparkle s={15} /> Laporan ESG bulanan (dengan estimasi CO₂e dan sertifikat serah terima ke pengolah) dikirim ke email invoice setiap awal bulan.</div>
    </Page>
  )
}

/* ---------------- Tagihan ---------------- */
function Tagihan() {
  useDocTitle('Tagihan & Paket')
  const toast = useToast()
  const { data: d, error, reload } = useApi('/portal/invoices')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(null)
  if (error && !d) return <ErrorState error={error} onRetry={reload} />
  if (!d) return <Loading rows={2} />
  const open = d.invoices.find((x) => x.status === 'unpaid')
  const latest = open || d.invoices[0]
  const request = async (type, msg) => {
    setBusy(true)
    try { await api('/portal/requests', { method: 'POST', body: { type } }); toast(msg) } catch (e) { toast(e.message, 'err') } finally { setBusy(false) }
  }
  const pay = async () => {
    setBusy(true)
    try { await api(`/portal/invoices/${confirm.id}/pay`, { method: 'POST' }); toast(`${confirm.number} lunas (simulasi)`); setConfirm(null); reload() } catch (e) { toast(e.message, 'err') } finally { setBusy(false) }
  }
  const PAY = { qris: 'QRIS', va: 'Virtual Account', card: 'Kartu' }
  return (
    <Page title={<>Tagihan &amp; <span className="serif">paket</span></>} sub="Invoice, potongan Saldo Jelantah, dan pengaturan langganan.">
      <div className="p-grid" style={{ gridTemplateColumns: '1.1fr 1fr', alignItems: 'start' }}>
        <div className="pcard dark">
          <div className="plan-lbl">PAKET AKTIF <span className="badge badge-ok"><span className="dot" style={{ width: 6, height: 6 }} /> {d.trial ? 'Uji coba' : 'Aktif'}</span></div>
          <div style={{ fontSize: 26, fontWeight: 500, margin: '14px 0 10px' }}>{d.plan.name} · {rupiah(d.plan.price)}/bulan</div>
          <div className="small" style={{ opacity: .9, maxWidth: 360 }}>{d.plan.perWeek}×/minggu · {d.plan.capacity > 1000 ? 'kapasitas kontrak' : `${d.plan.capacity} kg/bulan`} · {d.plan.contract}{d.trial ? ` · uji coba s.d. ${fmtDate(d.trial.ends, { weekday: false, year: true })}` : ` · kontrak s.d. ${fmtDate(d.plan.contractEnds, { weekday: false, year: true })}`}</div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
            {d.plan.id !== 'grup' && <button className="btn btn-lime btn-sm" style={{ height: 42 }} disabled={busy} onClick={() => request('upgrade', 'Permintaan naik paket terkirim. Account manager menghubungimu.')}>Naik paket</button>}
            <button className="btn btn-outline-lime btn-sm" style={{ height: 42 }} disabled={busy} onClick={() => request('manage', 'Permintaan perubahan langganan terkirim.')}>Ubah langganan</button>
          </div>
        </div>
        {latest ? (
          <div className="pcard">
            <div className="card-head"><b style={{ fontWeight: 600 }}>{latest.number} · {latest.periodLabel}</b><span className={`badge ${latest.status === 'paid' ? 'badge-ok' : 'badge-warn'}`}><span className="dot" style={{ width: 6, height: 6 }} /> {latest.status === 'paid' ? 'Lunas' : `Jatuh tempo ${fmtDate(latest.due, { weekday: false })}`}</span></div>
            {[[latest.plan, rupiah(latest.amount)], ['Kredit SLA', latest.slaCredit ? `− ${rupiah(latest.slaCredit)}` : 'Rp0'], ['Potongan Saldo Jelantah', latest.deduction ? `− ${rupiah(latest.deduction)}` : 'Rp0']].map(([k, v]) => (
              <div className="sum-row" key={k}><span className="muted">{k}</span><b style={{ color: v.startsWith('−') ? 'var(--ok-text)' : undefined }}>{v}</b></div>
            ))}
            <div className="sum-total"><b style={{ fontWeight: 600 }}>Total dibayar</b><span>{rupiah(latest.total)}</span></div>
            <div className="note-grey"><I.qr s={16} /> {PAY[d.payMethod]} · invoice ke {d.invoiceEmail}</div>
            <button className="btn btn-green btn-block" style={{ height: 52 }} disabled={latest.status === 'paid'} onClick={() => setConfirm(latest)}>{latest.status === 'paid' ? <><I.check s={16} /> Sudah dibayar</> : 'Bayar sekarang'}</button>
          </div>
        ) : (
          <div className="pcard">
            <h2 className="h3">Belum ada tagihan</h2>
            <p className="muted small" style={{ marginTop: 8 }}>{d.trial ? `Tagihan pertama terbit ${fmtDate(d.trial.ends, { full: true, year: true })}, setelah uji coba selesai. Saldo jelantah selama uji coba langsung memotongnya.` : 'Tagihan pertama terbit di awal periode langganan.'}</p>
          </div>
        )}
      </div>
      {d.invoices.length > 0 && (
        <div className="pcard flush" style={{ marginTop: 20 }}>
          <h2 className="h3" style={{ padding: 24 }}>Riwayat invoice</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">Nomor</th><th scope="col">Periode</th><th scope="col">Paket</th><th scope="col">Potongan saldo</th><th scope="col">Total</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {d.invoices.map((x) => (
                  <tr key={x.id}><td>{x.number}</td><td>{x.periodLabel}</td><td>{x.plan}</td><td>{x.deduction ? `− ${rupiah(x.deduction)}` : '—'}</td><td>{rupiah(x.total)}</td><td><span className={`badge ${x.status === 'paid' ? 'badge-ok' : 'badge-warn'}`}><span className="dot" style={{ width: 6, height: 6 }} /> {x.status === 'paid' ? 'Lunas' : 'Menunggu'}</span></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {confirm && (
        <Modal onClose={() => setConfirm(null)} title={`Bayar ${confirm.number}`} icon={<I.qr />}>
          <p className="muted" style={{ fontSize: 14.5 }}>Total <b style={{ color: 'var(--n900)' }}>{rupiah(confirm.total)}</b> via {PAY[d.payMethod]}.</p>
          <div className="note-warn" style={{ marginTop: 14 }}><I.help s={15} /> Payment gateway belum tersambung di versi pilot ini. Menekan tombol di bawah hanya menandai invoice lunas sebagai simulasi, tanpa memotong uang.</div>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setConfirm(null)}>Batal</button>
            <button className="btn btn-green" disabled={busy} onClick={pay}>{busy ? <span className="spinner sm" /> : 'Tandai lunas (simulasi)'}</button>
          </div>
        </Modal>
      )}
    </Page>
  )
}

/* ---------------- Outlet ---------------- */
function Outlet() {
  useDocTitle('Outlet & Perangkat')
  const { data: d, error, reload } = useApi('/portal/outlets')
  if (error && !d) return <ErrorState error={error} onRetry={reload} />
  if (!d) return <Loading rows={2} />
  const ST = { online: ['badge-ok', 'Online'], pending: ['badge-warn', 'Dipasang saat survei'], none: ['badge-grey', 'Tanpa Kitchen Bin'], offline: ['badge-grey', 'Offline'] }
  return (
    <Page title={<>Outlet &amp; <span className="serif">perangkat</span></>} sub="Alamat jemput, akses kendaraan, dan status Kitchen Bin per outlet.">
      <div style={{ display: 'grid', gap: 16 }}>
        {d.outlets.map((o) => (
          <div className="pcard outlet" key={o.id}>
            <span className="ic-box"><I.store /></span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600 }}>{o.name}</div>
              <div className="muted small">{o.address}</div>
              <div className="outlet-meta"><span>Bongkar {o.unload}</span><span>Akses {o.access.toLowerCase()}</span>{o.kgWeek > 0 && <span>± {o.kgWeek} kg/minggu</span>}{o.literWeek > 0 && <span>± {o.literWeek} L jelantah/minggu</span>}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="muted small">{o.bin || 'Kitchen Bin'}</div>
              <span className={`badge ${ST[o.binStatus]?.[0] || 'badge-grey'}`}><span className="dot" style={{ width: 6, height: 6 }} /> {ST[o.binStatus]?.[1] || o.binStatus}</span>
            </div>
          </div>
        ))}
        <a className="btn btn-dashed" href="mailto:halo@lestari.id?subject=Tambah%20outlet"><I.plus /> Minta tambah outlet ke tim Lestari</a>
      </div>
    </Page>
  )
}

/* ---------------- Tim ---------------- */
function Tim() {
  useDocTitle('Tim & Akses')
  const toast = useToast()
  const { data: d, error, reload } = useApi('/portal/team')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('Manajer outlet')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (error && !d) return <ErrorState error={error} onRetry={reload} />
  if (!d) return <Loading rows={2} />
  const invite = async (e) => {
    e.preventDefault(); setErr('')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Masukkan email yang valid.')
    setBusy(true)
    try { await api('/portal/team', { method: 'POST', body: { email, role } }); toast(`Undangan dikirim ke ${email}`); setEmail(''); reload() } catch (e2) { setErr(e2.fields?.email || e2.message) } finally { setBusy(false) }
  }
  const remove = async (id, em) => {
    try { await api(`/portal/team/${id}`, { method: 'DELETE' }); toast(`Akses ${em} dicabut`); reload() } catch (e2) { toast(e2.message, 'err') }
  }
  const ROLES = { 'Manajer outlet': 'Lihat data & atur jadwal jemput', Keuangan: 'Lihat & bayar tagihan', 'Staf dapur': 'Lihat panduan & Waste Intelligence' }
  return (
    <Page title={<>Tim &amp; <span className="serif">akses</span></>} sub="Beri akses sesuai peran. Hanya pemilik yang bisa mengubah paket.">
      <div className="p-grid" style={{ gridTemplateColumns: '1fr 1fr', alignItems: 'start' }}>
        <form className="pcard" onSubmit={invite} noValidate>
          <h2 className="h3" style={{ marginBottom: 16 }}>Undang anggota tim</h2>
          <div className="field">
            <label htmlFor="inv-email">Email</label>
            <div className={`input${err ? ' invalid' : ''}`}><input id="inv-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="manajer@usahamu.id" aria-invalid={err ? 'true' : undefined} /></div>
            {err && <span className="field-error" role="alert">{err}</span>}
          </div>
          <div className="field" style={{ marginTop: 16 }}>
            <span className="label">Peran</span>
            <div style={{ display: 'grid', gap: 8 }} role="radiogroup" aria-label="Peran">
              {Object.entries(ROLES).map(([r, desc]) => (
                <button type="button" role="radio" aria-checked={role === r} key={r} className={`opt sm${role === r ? ' on' : ''}`} onClick={() => setRole(r)}><span className="radio" /><div style={{ textAlign: 'left' }}><div style={{ fontWeight: 600, fontSize: 14 }}>{r}</div><div className="muted" style={{ fontSize: 12 }}>{desc}</div></div></button>
              ))}
            </div>
          </div>
          <button className="btn btn-green btn-block" style={{ marginTop: 18 }} disabled={busy}>{busy ? <span className="spinner sm" /> : 'Kirim undangan'}</button>
        </form>
        <div className="pcard">
          <h2 className="h3" style={{ marginBottom: 12 }}>Anggota</h2>
          <div className="member"><span className="avatar">{d.owner.name.slice(0, 2).toUpperCase()}</span><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 14 }}>{d.owner.name}</div><div className="muted truncate" style={{ fontSize: 12 }}>{d.owner.email}</div></div><span className="badge badge-dark">Pemilik</span></div>
          {d.invites.map((m) => (
            <div className="member" key={m.id}><span className="avatar light">{m.email.slice(0, 2).toUpperCase()}</span><div style={{ flex: 1, minWidth: 0 }}><div className="truncate" style={{ fontWeight: 600, fontSize: 14 }}>{m.email}</div><div className="muted" style={{ fontSize: 12 }}>{m.role} · undangan terkirim</div></div><button className="link-btn danger" onClick={() => remove(m.id, m.email)} aria-label={`Cabut akses ${m.email}`}>Cabut</button></div>
          ))}
          {d.invites.length === 0 && <p className="muted small" style={{ marginTop: 8 }}>Belum ada anggota lain. Undang manajer outlet supaya jadwal jemput tidak bergantung padamu.</p>}
        </div>
      </div>
    </Page>
  )
}
