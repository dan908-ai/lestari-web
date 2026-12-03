import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { I } from './Icons.jsx'

// Dialog yang bisa diakses: fokus terkunci di dalam, Esc menutup, fokus kembali ke pemicu saat ditutup.
export function Modal({ title, icon, tone, onClose, children }) {
  const ref = useRef(null)
  const id = useId()
  useEffect(() => {
    const prev = document.activeElement
    const el = ref.current
    const focusables = () => [...el.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled)
    focusables()[1]?.focus() || focusables()[0]?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose() }
      if (e.key === 'Tab') {
        const f = focusables(); if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; prev?.focus?.() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return createPortal(
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" ref={ref} role="dialog" aria-modal="true" aria-labelledby={id}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span className={`modal-ic${tone ? ' ' + tone : ''}`}>{icon}</span>
          <button type="button" className="icon-plain" onClick={onClose} aria-label="Tutup"><I.x s={18} /></button>
        </div>
        <h2 id={id} style={{ fontSize: 24, marginTop: 16, marginBottom: 12 }}>{title}</h2>
        {children}
      </div>
    </div>,
    document.body,
  )
}
