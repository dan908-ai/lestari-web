// Dipakai bersama oleh frontend (React) dan backend (Node) supaya harga & aturan selalu sama.
export const plans = [
  {
    id: 'jemput', name: 'Jemput', price: 275000, short: 'Rp275 rb',
    desc: 'Untuk warung & resto kecil yang ingin dapur bersih dan jelantah tercatat.',
    meta: '1×/minggu · 60 kg · bulanan', contract: 'Bulanan · tanpa kontrak', contractMonths: 1, capacity: 60, perWeek: 1, bin: false,
    feats: ['Jemput 1×/minggu (60 kg)', 'Tong 120 L + jeriken 20 L', 'Saldo Jelantah potong tagihan', 'Dashboard dasar', 'Bulanan, tanpa kontrak'],
  },
  {
    id: 'hemat', name: 'Hemat', price: 525000, short: 'Rp525 rb', rec: true,
    desc: 'Untuk resto menengah, katering, dan SPPG yang ingin menekan biaya bahan baku.',
    meta: '2×/minggu · 150 kg · Kitchen Bin · Waste Intelligence · kontrak 6 bln', contract: 'Bulanan · kontrak 6 bln', contractMonths: 6, capacity: 150, perWeek: 2, bin: true,
    feats: ['Jemput 2×/minggu (150 kg)', 'Kitchen Bin dipinjamkan', 'Waste Intelligence', 'Saldo Jelantah potong tagihan', 'Laporan ESG bulanan · kontrak 6 bln'],
  },
  {
    id: 'grup', name: 'Grup', price: 1000000, short: 'Rp1 jt+', from: true,
    desc: 'Untuk brand multi-outlet & hotel yang butuh perbandingan antar-outlet.',
    meta: '3×/minggu · multi-outlet · account manager · kontrak 12 bln', contract: 'Bulanan · kontrak 12 bln', contractMonths: 12, capacity: 9999, perWeek: 3, bin: true,
    feats: ['Jemput 3×/minggu / kontrak', 'Kitchen Bin per outlet', 'Perbandingan antar-outlet', 'Sertifikat QC jelantah', 'Account manager · kontrak 12 bln'],
  },
]

export const planById = (id) => plans.find((p) => p.id === id)

// Harga acuan jelantah per grade (contoh pilot; bertanggal di portal)
export const OIL_PRICES = { A: 4300, B: 3500, C: 2000 }
export const OIL_PRICE = 4000 // dipakai kalkulator publik (konservatif)
export const MAX_DEDUCTION = 0.7 // saldo jelantah memotong tagihan maks 70%

export const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
export const DAYFULL = { Sen: 'Senin', Sel: 'Selasa', Rab: 'Rabu', Kam: 'Kamis', Jum: 'Jumat', Sab: 'Sabtu', Min: 'Minggu' }
export const SURVEY_TIMES = ['08.00', '09.00', '10.00', '13.00', '14.00', '15.00']
export const WASTE_CATS = ['Sisa piring', 'Masakan berlebih', 'Bahan rusak', 'Lainnya']

export const rupiah = (n) => 'Rp' + Math.round(n || 0).toLocaleString('id-ID')

export function estimate({ belanja = 0, liter = 0, kgDay = 0, jenis = 'Restoran' }) {
  const kgWeek = kgDay * 7
  let planId = 'jemput'
  if (kgWeek > 150 || jenis === 'Hotel') planId = 'grup'
  else if (belanja >= 15000000 || kgWeek > 60 || jenis === 'Katering' || jenis === 'Dapur SPPG') planId = 'hemat'
  const plan = planById(planId)
  const saldo = liter * 4.3 * OIL_PRICE
  const potong = Math.min(saldo, plan.price * MAX_DEDUCTION)
  const tagihan = plan.price - potong
  return { plan, saldo, potong, tagihan, hematLo: belanja * 0.01, hematHi: belanja * 0.03, capped: saldo > plan.price * MAX_DEDUCTION }
}
