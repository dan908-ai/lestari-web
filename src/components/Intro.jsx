import { useEffect, useState } from 'react'
import { I } from './Icons.jsx'
import { LogoSvg } from './LogoSvg.jsx'

const KEY = 'lestari-intro-seen'

function seen() {
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}
function markSeen() {
  try { localStorage.setItem(KEY, '1') } catch { /* ignore */ }
}

const outer = [I.sack, I.globe, I.pin, I.truck, I.coins, I.sprout]
const inner = [I.scale, I.bowl, I.jerry]

export default function Intro() {
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [show, setShow] = useState(() => !seen() && !reduce)
  const [stage, setStage] = useState(0)
  const [out, setOut] = useState(false)

  useEffect(() => {
    if (!show) return
    const t = [
      setTimeout(() => setStage(1), 200),
      setTimeout(() => setStage(2), 900),
      setTimeout(() => setStage(3), 1600),
      setTimeout(() => finish(), 3000),
    ]
    return () => t.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show])

  function finish() {
    markSeen()
    setOut(true)
    setTimeout(() => setShow(false), 600)
  }

  if (!show) return null
  const cls = ['intro', stage >= 1 && 's1', stage >= 2 && 's2', stage >= 3 && 's3', out && 'out'].filter(Boolean).join(' ')
  return (
    <div className={cls} role="dialog" aria-label="Intro Lestari">
      <button className="skip" onClick={finish}>Lewati intro <I.arrowR s={14} /></button>
      <div className="orbit-wrap">
        <div className="orbit-glow" />
        <div className="ring r1" />
        <div className="ring r2" />
        <div className="orbit-icons">
          {outer.map((Ic, i) => {
            const a = (i / outer.length) * Math.PI * 2 - Math.PI / 2
            return <div key={i} className="oi" style={{ left: `${50 + 50 * Math.cos(a)}%`, top: `${50 + 50 * Math.sin(a)}%` }}><Ic s={22} /></div>
          })}
        </div>
        <div className="orbit-icons inner">
          {inner.map((Ic, i) => {
            const a = (i / inner.length) * Math.PI * 2 + 0.4
            return <div key={i} className="oi" style={{ left: `${50 + 50 * Math.cos(a)}%`, top: `${50 + 50 * Math.sin(a)}%`, width: 42, height: 42 }}><Ic s={20} /></div>
          })}
        </div>
        <div className="intro-mark"><LogoSvg mark h={100} /></div>
      </div>
      <div className="wm" style={{ marginTop: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18 }}><LogoSvg h={34} /></div>
        <div className="h-hero" style={{ fontSize: 'clamp(34px,5vw,56px)' }}>Sisa dapur jadi data,<br /><span style={{ color: 'var(--green-500)' }}>jelantah jadi uang.</span></div>
      </div>
    </div>
  )
}
