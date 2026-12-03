import { useEffect, useState } from 'react'
import { I } from './Icons.jsx'
import { LogoSvg } from './LogoSvg.jsx'

// Intro cerita S01–S07 (Figma: 02a · Intro Cerita)
const KEY = 'lestari-intro-seen'
const SCENES = [
  { tag: '01 · DAPUR', text: 'Setiap hari, dapur menyisakan makanan & jelantah.' },
  { tag: '02 · PILAH', text: 'Pilah, lalu masukkan ke Kitchen Bin Lestari.' },
  { tag: '03 · TIMBANG', text: 'Ditimbang, difoto, dan tercatat otomatis.' },
  { tag: '04 · OLAH', text: 'Diolah jadi pakan ikan dan pupuk organik.' },
  { tag: '05 · KEMBALI KE TANAH', text: 'Pupuk kembali menyuburkan tanah…' },
  { tag: '06 · TUMBUH', text: '…dan menumbuhkan panen berikutnya.' },
  { tag: '', text: '' },
  { tag: '', text: '', orbit: true },
]
const DUR = [1900, 1900, 1900, 2100, 1700, 1900, 1500, 3200]

function seen() {
  try { return localStorage.getItem(KEY) === '1' } catch { return true }
}
function markSeen() {
  try { localStorage.setItem(KEY, '1') } catch { /* ignore */ }
}

function Bin({ open, glow }) {
  return (
    <div className={`st-bin${glow ? ' glow' : ''}`}>
      <svg width="170" height="210" viewBox="0 0 170 210" fill="none">
        <g className={`st-lid${open ? ' open' : ''}`}>
          <rect x="70" y="0" width="30" height="10" rx="4" fill="#0a3d2c" />
          <rect x="10" y="8" width="150" height="20" rx="10" fill="#0a3d2c" />
        </g>
        <rect x="20" y="30" width="130" height="155" rx="14" fill="#0e4430" />
        <rect x="20" y="70" width="130" height="7" fill="#0a3d2c" />
        <rect x="45" y="95" width="80" height="6" rx="3" fill="#cef17b" />
        <text x="85" y="128" textAnchor="middle" fill="#fff" fontFamily="Inter, sans-serif" fontSize="13" fontWeight="600" letterSpacing="0.5">LESTARI</text>
        <circle cx="48" cy="192" r="12" fill="#0a3d2c" />
        <circle cx="122" cy="192" r="12" fill="#0a3d2c" />
      </svg>
    </div>
  )
}

function Food() {
  const items = [
    ['#f0a93b', -70, 0, 'ellipse'], ['#e4572e', -20, -30, 'circle'], ['#7cbf3f', 30, -20, 'leaf'], ['#f5c542', 70, 5, 'rect'], ['#c9e07a', 0, -60, 'circle'],
  ]
  return (
    <div className="st-food">
      {items.map(([c, x, y, s], i) => (
        <span key={i} style={{ '--x': `${x}px`, '--y': `${y}px`, animationDelay: `${i * 0.12}s`, background: c, borderRadius: s === 'circle' ? '50%' : s === 'leaf' ? '60% 0' : s === 'ellipse' ? '50% / 40%' : 4, width: s === 'rect' ? 18 : 22, height: s === 'ellipse' ? 14 : 20 }} />
      ))}
    </div>
  )
}

function Plant({ big }) {
  return (
    <svg className={`st-plant${big ? ' big' : ''}`} width="160" height="200" viewBox="0 0 160 200" fill="none">
      <rect className="stem" x="77" y="20" width="6" height="180" rx="3" fill="#3f9a3a" />
      <circle className="bud" cx="80" cy="18" r="6" fill="#cef17b" />
      <ellipse className="lf l1" cx="52" cy="160" rx="28" ry="11" transform="rotate(20 52 160)" fill="#69bf48" />
      <ellipse className="lf l2" cx="108" cy="152" rx="28" ry="11" transform="rotate(-20 108 152)" fill="#5aaf3c" />
      <ellipse className="lf l3" cx="45" cy="90" rx="34" ry="14" transform="rotate(25 45 90)" fill="#69bf48" />
      <ellipse className="lf l4" cx="112" cy="68" rx="34" ry="14" transform="rotate(-20 112 68)" fill="#5aaf3c" />
      <ellipse className="lf l5" cx="58" cy="40" rx="24" ry="10" transform="rotate(25 58 40)" fill="#7fcd5a" />
      <ellipse className="lf l6" cx="104" cy="30" rx="24" ry="10" transform="rotate(-25 104 30)" fill="#7fcd5a" />
    </svg>
  )
}

export default function Intro() {
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [show, setShow] = useState(() => !seen() && !reduce)
  const [i, setI] = useState(0)
  const [out, setOut] = useState(false)

  useEffect(() => {
    if (!show) return
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter') finish() }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show])

  useEffect(() => {
    if (!show || out) return
    const t = setTimeout(() => (i < SCENES.length - 1 ? setI(i + 1) : finish()), DUR[i])
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, show, out])

  function finish() {
    markSeen()
    setOut(true)
    setTimeout(() => setShow(false), 700)
  }

  if (!show) return null
  const s = SCENES[i]
  const n = i + 1
  return (
    <div className={`story${out ? ' out' : ''}`} role="dialog" aria-modal="true" aria-label="Intro cerita Lestari">
      <button className="skip" onClick={finish} autoFocus>Lewati intro <I.arrowR s={14} /></button>
      <div className="st-caption" key={'c' + i}>
        {s.tag && <div className="st-tag">{s.tag}</div>}
        {s.text && <h2>{s.text}</h2>}
      </div>

      <div className={`st-glow g${n}`} />
      <div className="st-hill back" />
      <div className="st-hill front" />

      <div className="st-stage">
        <div className={`st-layer${n <= 3 ? ' on' : ''}`}>
          {n === 2 && <Food />}
          {n === 3 && <div className="st-chip"><span className="dot" style={{ color: 'var(--lime-500)' }} /> 4,2 kg · Sisa makanan tercatat</div>}
          <Bin open={n === 2} glow={n === 3} />
        </div>

        <div className={`st-layer olah${n === 4 ? ' on' : ''}`}>
          <div className="st-prod left">
            <svg width="130" height="110" viewBox="0 0 130 110"><ellipse cx="65" cy="92" rx="62" ry="14" fill="#d7ebf2" /><ellipse cx="58" cy="35" rx="40" ry="20" fill="#3b8db0" /><path d="M95 35 L125 18 L125 52 Z" fill="#3b8db0" /><circle cx="35" cy="31" r="4" fill="#fff" /><circle cx="35" cy="31" r="2" fill="#111" />{[[30, 92], [52, 96], [72, 90], [92, 94], [60, 102]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="4" fill="#7a4b26" />)}</svg>
            <span className="st-lbl">Pakan ikan &amp; maggot</span>
          </div>
          <div className="st-prod right">
            <svg width="120" height="120" viewBox="0 0 120 120"><rect x="38" y="4" width="44" height="12" rx="4" fill="#b58e5a" /><rect x="28" y="12" width="64" height="80" rx="12" fill="#ddc49b" /><ellipse cx="50" cy="52" rx="9" ry="15" transform="rotate(25 50 52)" fill="#4caa3a" /><ellipse cx="70" cy="48" rx="8" ry="13" transform="rotate(-25 70 48)" fill="#5bbd46" />{[[20, 100], [34, 108], [86, 104], [100, 96], [108, 108]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="5" fill="#5a3418" />)}</svg>
            <span className="st-lbl">Pupuk organik</span>
          </div>
          {[[-180, -110, '#f0a93b', 12], [40, -150, '#6cc04a', 8], [-110, 70, '#6cc04a', 12], [150, 90, '#f0a93b', 9], [180, -60, '#cef17b', 9], [-40, 140, '#cef17b', 7]].map(([x, y, c, r], k) => (
            <span key={k} className="st-particle" style={{ left: `calc(50% + ${x}px)`, top: `calc(50% + ${y}px)`, width: r, height: r, background: c, animationDelay: `${k * 0.25}s` }} />
          ))}
        </div>

        <div className={`st-layer grow${n === 5 || n === 6 ? ' on' : ''}`}>
          <Plant big={n === 6} />
          <svg className={`st-sprout l${n === 6 ? ' on' : ''}`} width="34" height="40" viewBox="0 0 34 40"><ellipse cx="11" cy="22" rx="9" ry="17" transform="rotate(-12 11 22)" fill="#7cc95a" /><ellipse cx="23" cy="22" rx="9" ry="17" transform="rotate(12 23 22)" fill="#4fa437" /></svg>
          <svg className={`st-sprout r${n === 6 ? ' on' : ''}`} width="34" height="40" viewBox="0 0 34 40"><ellipse cx="11" cy="22" rx="9" ry="17" transform="rotate(-12 11 22)" fill="#7cc95a" /><ellipse cx="23" cy="22" rx="9" ry="17" transform="rotate(12 23 22)" fill="#4fa437" /></svg>
        </div>

        <div className={`st-layer logo${n === 7 ? ' on' : ''}`} style={{ display: n === 8 ? 'none' : undefined }}>
          <LogoSvg mark h={92} />
          <div className="st-wm"><LogoSvg h={34} /></div>
        </div>
      </div>


      {/* O01–O05: orbit + headline, lalu masuk ke situs */}
      <div className={`st-orbit${n === 8 ? ' on' : ''}`}>
        <div className="orb">
          <div className="ring r1" /><div className="ring r2" />
          <div className="spin">{[I.sack, I.globe, I.pin, I.truck, I.coins, I.sprout].map((Ic, k) => { const a = (k / 6) * Math.PI * 2 - Math.PI / 2; return <span key={k} className="oi" style={{ left: `${50 + 50 * Math.cos(a)}%`, top: `${50 + 50 * Math.sin(a)}%`, animationDelay: `${0.2 + k * 0.1}s` }}><Ic s={22} /></span> })}</div>
          <div className="spin in">{[I.scale, I.bowl, I.jerry].map((Ic, k) => { const a = (k / 3) * Math.PI * 2 + 0.4; return <span key={k} className="oi" style={{ left: `${50 + 50 * Math.cos(a)}%`, top: `${50 + 50 * Math.sin(a)}%`, animationDelay: `${0.5 + k * 0.1}s` }}><Ic s={20} /></span> })}</div>
          <div className="orb-mark"><LogoSvg mark h={84} /></div>
        </div>
        <div className="orb-wm"><LogoSvg h={30} /></div>
        <h1 className="orb-h">Sisa dapur jadi data,<br /><span>jelantah jadi uang.</span></h1>
      </div>

      <div className="st-dots">{SCENES.map((_, k) => <span key={k} className={k === i ? 'on' : k < i ? 'done' : ''} />)}</div>
    </div>
  )
}
