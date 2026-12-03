import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { I } from './Icons.jsx'
import { plans, useOrder } from '../store.jsx'

const DEFAULT_DAYS = { jemput: ['Sel'], hemat: ['Sel', 'Jum'], grup: ['Sen', 'Rab', 'Jum'] }

export function PricingCards() {
  const [yearly, setYearly] = useState(false)
  const { set } = useOrder()
  const nav = useNavigate()
  const choose = (id) => { set({ planId: id, pickupDays: DEFAULT_DAYS[id] }); nav('/daftar/1') }
  const fmt = (p) => {
    if (!yearly) return p.short
    const v = (p.price * 10) / 1e6
    return `Rp${v.toLocaleString('id-ID', { maximumFractionDigits: 2 })} jt${p.from ? '+' : ''}`
  }
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 48 }}>
        <div className="seg" role="tablist" aria-label="Periode tagihan">
          <button role="tab" aria-selected={!yearly} className={!yearly ? 'on' : ''} onClick={() => setYearly(false)}>Bulanan</button>
          <button role="tab" aria-selected={yearly} className={yearly ? 'on' : ''} onClick={() => setYearly(true)}>Tahunan <span className="badge badge-lime" style={{ fontSize: 10.5 }}>Gratis 2 bulan</span></button>
        </div>
      </div>
      <div className="pricing">
        {plans.map((p) => (
          <article key={p.id} className={`price-card${p.rec ? ' rec' : ''}`} aria-label={`Paket ${p.name}`}>
            {p.rec && <span className="badge badge-lime" style={{ marginBottom: 14 }}>Paling banyak dipilih</span>}
            <h3>{p.name}</h3>
            <p className="muted" style={{ fontSize: 14, marginTop: 14, minHeight: 42 }}>{p.desc}</p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '22px 0' }}>
              <span className="amt">{fmt(p)}</span><span className="muted small">/outlet/{yearly ? 'tahun' : 'bulan'}</span>
            </div>
            <button className={`btn btn-block ${p.rec ? 'btn-lime' : 'btn-green'}`} style={{ height: 56 }} onClick={() => choose(p.id)}>Mulai uji coba {p.name}</button>
            <div style={{ borderTop: '1px solid var(--n200)', margin: '20px 0 22px' }} />
            <ul>{p.feats.map((f) => <li key={f}><I.check s={14} /> {f}</li>)}</ul>
          </article>
        ))}
      </div>
    </>
  )
}
