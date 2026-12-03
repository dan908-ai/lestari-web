import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { I } from './Icons.jsx'
import { LogoSvg } from './LogoSvg.jsx'
import { useAuth } from '../lib/hooks.jsx'

export const Logo = ({ variant = 'color', h = 40 }) => <LogoSvg variant={variant} h={h} style={{ display: 'block' }} />

export function Pill({ to, kind = 'lime', children, onClick, type }) {
  const nav = useNavigate()
  const go = (e) => { if (onClick) onClick(e); if (to) nav(to) }
  return (
    <button type={type || 'button'} className={`pill pill-${kind}`} onClick={go}>
      {children}
      <span className="arr" aria-hidden="true"><I.arrowUR /></span>
    </button>
  )
}

export const Eyebrow = ({ children, lime }) => <div className={`eyebrow${lime ? ' lime' : ''}`}>[ {children} ]</div>

const links = [
  ['Cara Kerja', '/#cara-kerja'],
  ['Solusi', '/#solusi'],
  ['Harga', '/harga'],
  ['Dampak', '/#rantai-pasok'],
  ['FAQ', '/#faq'],
]

export function Navbar({ solid }) {
  const [open, setOpen] = useState(false)
  const { user } = useAuth()
  const loc = useLocation()
  useEffect(() => { setOpen(false) }, [loc.pathname, loc.hash])
  return (
    <div className={`nav-wrap${solid ? ' solid' : ''}`}>
      <div className="container" style={{ maxWidth: 1328 }}>
        <nav className="navbar" aria-label="Navigasi utama">
          <Link to="/" aria-label="Lestari beranda"><Logo h={40} /></Link>
          <div className="links">
            {links.map(([l, h]) => <NavLink key={l} to={h} className={() => ''}>{l}</NavLink>)}
          </div>
          <div className="right">
            {user ? <Link className="masuk" to="/portal">Portal Mitra</Link> : <Link className="masuk" to="/masuk">Masuk</Link>}
            <Link className="btn btn-green" to="/daftar/1">Jadwalkan Survei</Link>
            <button className="burger" aria-label={open ? 'Tutup menu' : 'Buka menu'} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>{open ? <I.x /> : <I.menu />}</button>
          </div>
        </nav>
        <div id="mobile-menu" className={`mobile-menu${open ? ' open' : ''}`} hidden={!open}>
          {links.map(([l, h]) => <Link key={l} to={h}>{l}</Link>)}
          {user ? <Link to="/portal">Portal Mitra</Link> : <Link to="/masuk">Masuk</Link>}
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
          <div><h2 className="foot-h">Produk</h2><ul><li><Link to="/#cara-kerja">Cara Kerja</Link></li><li><Link to="/harga">Harga</Link></li><li><Link to="/harga#kalkulator">Kalkulator Hemat</Link></li><li><Link to="/masuk">Portal Mitra</Link></li></ul></div>
          <div><h2 className="foot-h">Solusi</h2><ul><li><Link to="/#solusi">Restoran</Link></li><li><Link to="/#solusi">Katering &amp; SPPG</Link></li><li><Link to="/#solusi">Hotel &amp; Grup</Link></li></ul></div>
          <div><h2 className="foot-h">Perusahaan</h2><ul><li><Link to="/#tentang">Tentang</Link></li><li><Link to="/#rantai-pasok">Mitra Pengolah</Link></li><li><Link to="/#pilot">Program Pilot</Link></li><li><a href="mailto:halo@lestari.id">halo@lestari.id</a></li></ul></div>
        </div>
        <div className="copy">© 2026 LESTARI · Surabaya · Smart Circular Waste Supply Chain</div>
      </div>
      <div className="batik" aria-hidden="true" />
    </footer>
  )
}
