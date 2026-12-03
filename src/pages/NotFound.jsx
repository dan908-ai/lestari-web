import { Link } from 'react-router-dom'
import { Navbar, Footer } from '../components/Site.jsx'
import { useDocTitle } from '../lib/hooks.jsx'

export default function NotFound() {
  useDocTitle('Halaman tidak ditemukan')
  return (
    <>
      <Navbar solid />
      <main id="main" className="page-error" style={{ minHeight: '70vh' }}>
        <div className="eyebrow">[ 404 ]</div>
        <h1>Halaman ini <span className="serif">tidak ditemukan</span></h1>
        <p className="muted">Tautannya mungkin salah ketik atau halamannya sudah dipindah.</p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link className="btn btn-green" to="/">Ke beranda</Link>
          <Link className="btn btn-outline" to="/harga">Lihat paket</Link>
        </div>
      </main>
      <Footer />
    </>
  )
}
