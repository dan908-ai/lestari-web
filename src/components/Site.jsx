import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { I } from './Icons.jsx'
import { LogoSvg } from './LogoSvg.jsx'

export const Logo = ({ variant = 'color', h = 40 }) => <LogoSvg variant={variant} h={h} style={{ display: 'block' }} />

export function Pill({ to, kind = 'lime', children, onClick, type }) {
  const nav = useNavigate()
  const go = (e) => { if (onClick) onClick(e); if (to) nav(to) }
  return (
    <button type={type || 'button'} className={`pill pill-${kind}`} onClick={go}>
      {children}
      <span className="arr"><I.arrowUR /></span>
    </button>
  )
}

export const Eyebrow = ({ children, lime }) => <div className={`eyebrow${lime ? ' lime' : ''}`}>[ {children} ]</div>

const links = [
  ['Cara Kerja', '/#cara-kerja'],
  ['Solusi', '/#fitur'],
  ['Harga', '/harga'],
  ['Dampak', '/#rantai-pasok'],
  ['FAQ', '/#faq'],
]

export function Navbar({ solid }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={`nav-wrap${solid ? ' solid' : ''}`}>
      <div className="container" style={{ maxWidth: 1328 }}>
        <div className="navbar">
          <Link to="/" aria-label="Lestari beranda"><Logo h={40} /></Link>
          <nav className="links">
            {links.map(([l, h]) =>
              h.startsWith('/#')
                ? <a key={l} href={h}>{l}</a>
                : <NavLink key={l} to={h}>{l}</NavLink>
            )}
          </nav>
          <div className="right">
            <Link className="masuk" to="/masuk">Masuk</Link>
            <Link className="btn btn-green" to="/daftar/1">Jadwalkan Survei</Link>
            <button className="burger" aria-label="Menu" onClick={() => setOpen(!open)}><I.menu /></button>
          </div>
        </div>
        <div className={`mobile-menu${open ? ' open' : ''}`}>
          {links.map(([l, h]) => <a key={l} href={h} onClick={() => setOpen(false)}>{l}</a>)}
          <Link to="/masuk">Masuk</Link>
          <Link className="btn btn-green" to="/daftar/1">Jadwalkan Survei</Link>
        </div>
      </div>
    </div>
  )
}

export function Footer() {
  return (
    <footer className="site">
      <div className="container">
        <div className="cols">
          <div>
            <Logo variant="light" h={40} />
            <p style={{ marginTop: 22, fontSize: 14.5, lineHeight: 1.45, color: 'rgba(255,255,255,.9)', maxWidth: 360 }}>
              Sisa dapur jadi data, jelantah jadi uang.<br />Layanan pengelolaan food waste &amp; minyak jelantah untuk bisnis kuliner di Surabaya.
            </p>
          </div>
          <div><h4>Produk</h4><ul><li><a href="/#cara-kerja">Cara Kerja</a></li><li><Link to="/harga">Harga</Link></li><li><Link to="/harga#kalkulator">Kalkulator Hemat</Link></li><li><Link to="/masuk">Portal Mitra</Link></li></ul></div>
          <div><h4>Solusi</h4><ul><li><a href="/#fitur">Restoran</a></li><li><a href="/#fitur">Katering &amp; SPPG</a></li><li><a href="/#fitur">Hotel &amp; Grup</a></li></ul></div>
          <div><h4>Perusahaan</h4><ul><li><a href="/#tentang">Tentang</a></li><li><a href="/#rantai-pasok">Mitra Pengolah</a></li><li><a href="/#rantai-pasok">Dampak</a></li><li><a href="mailto:halo@lestari.id">Kontak</a></li></ul></div>
        </div>
        <div className="copy">© 2026 LESTARI · Surabaya · Smart Circular Waste Supply Chain</div>
      </div>
      <div className="batik" aria-hidden="true" />
    </footer>
  )
}

export function Toast({ msg }) {
  if (!msg) return null
  return <div className="toast"><I.check s={16} /> {msg}</div>
}
