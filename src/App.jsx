import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { OrderProvider } from './store.jsx'
import Landing from './pages/Landing.jsx'
import Harga from './pages/Harga.jsx'
import Masuk from './pages/Masuk.jsx'
import Checkout from './pages/Checkout.jsx'
import { PortalLayout, Beranda, Waste, Jadwal, Jelantah, Tagihan, Segera } from './portal/Portal.jsx'

function ScrollHandler() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 60)
      return () => clearTimeout(t)
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

export default function App() {
  return (
    <OrderProvider>
      <BrowserRouter>
        <ScrollHandler />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/harga" element={<Harga />} />
          <Route path="/masuk" element={<Masuk />} />
          <Route path="/daftar" element={<Navigate to="/daftar/1" replace />} />
          <Route path="/daftar/:step" element={<Checkout />} />
          <Route path="/portal" element={<PortalLayout />}>
            <Route index element={<Beranda />} />
            <Route path="waste" element={<Waste />} />
            <Route path="jadwal" element={<Jadwal />} />
            <Route path="jelantah" element={<Jelantah />} />
            <Route path="tagihan" element={<Tagihan />} />
            <Route path="laporan" element={<Segera title="Laporan" desc="Laporan ESG bulanan dan ekspor CSV per outlet akan tersedia di sini setelah bulan pertama berjalan." />} />
            <Route path="outlet" element={<Segera title="Outlet & Perangkat" desc="Kelola outlet dan status Kitchen Bin (KB-0192 · online). Halaman ini masih dalam desain." />} />
            <Route path="tim" element={<Segera title="Tim & Akses" desc="Undang manajer outlet dan tim keuangan dengan peran berbeda. Halaman ini masih dalam desain." />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </OrderProvider>
  )
}
