import { Component, Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation, Navigate, Link } from 'react-router-dom'
import { OrderProvider } from './store.jsx'
import { AuthProvider, ToastProvider, useAuth } from './lib/hooks.jsx'
import Landing from './pages/Landing.jsx'

// Halaman selain beranda dimuat terpisah supaya unduhan pertama kecil.
const Harga = lazy(() => import('./pages/Harga.jsx'))
const Masuk = lazy(() => import('./pages/Masuk.jsx'))
const Checkout = lazy(() => import('./pages/Checkout.jsx'))
const Portal = lazy(() => import('./portal/Portal.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

function ScrollHandler() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 80)
      return () => clearTimeout(t)
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

export const PageLoader = () => (
  <div className="page-loader" role="status" aria-label="Memuat"><span className="spinner" /></div>
)

function RequireAuth({ children }) {
  const { user, loggedOut } = useAuth()
  const loc = useLocation()
  if (user === undefined) return <PageLoader />
  if (!user) return <Navigate to="/masuk" replace state={loggedOut ? null : { from: loc.pathname }} />
  return children
}

class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error) { console.error(error) }
  render() {
    if (!this.state.error) return this.props.children
    const chunk = /dynamically imported module|Failed to fetch|Loading chunk/i.test(String(this.state.error?.message))
    return (
      <div className="page-error">
        <h1>{chunk ? 'Versi baru tersedia' : 'Ada yang tidak beres'}</h1>
        <p className="muted">{chunk ? 'Situs baru saja diperbarui. Muat ulang untuk memakai versi terbaru.' : 'Halaman gagal ditampilkan. Coba muat ulang; jika berulang, hubungi halo@lestari.id.'}</p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          <button className="btn btn-green" onClick={() => window.location.reload()}>Muat ulang</button>
          <a className="btn btn-outline" href="/">Ke beranda</a>
        </div>
      </div>
    )
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <OrderProvider>
            <BrowserRouter>
              <a className="skip-link" href="#main">Lewati ke konten</a>
              <ScrollHandler />
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<Landing />} />
                  <Route path="/harga" element={<Harga />} />
                  <Route path="/masuk" element={<Masuk />} />
                  <Route path="/daftar" element={<Navigate to="/daftar/1" replace />} />
                  <Route path="/daftar/:step" element={<Checkout />} />
                  <Route path="/portal/*" element={<RequireAuth><Portal /></RequireAuth>} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </OrderProvider>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}

