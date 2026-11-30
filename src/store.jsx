import { createContext, useContext, useState } from 'react'

export const plans = [
  {
    id: 'jemput', name: 'Jemput', price: 275000, short: 'Rp275 rb',
    desc: 'Untuk warung & resto kecil yang ingin dapur bersih dan jelantah tercatat.',
    meta: '1×/minggu · 60 kg · bulanan', contract: 'Bulanan · tanpa kontrak', capacity: 60, perWeek: 1,
    feats: ['Jemput 1×/minggu (60 kg)', 'Tong 120 L + jeriken 20 L', 'Saldo Jelantah potong tagihan', 'Dashboard dasar', 'Bulanan, tanpa kontrak'],
  },
  {
    id: 'hemat', name: 'Hemat', price: 525000, short: 'Rp525 rb', rec: true,
    desc: 'Untuk resto menengah, katering, dan SPPG yang ingin menekan biaya bahan baku.',
    meta: '2×/minggu · 150 kg · Kitchen Bin · Waste Intelligence · kontrak 6 bln', contract: 'Bulanan · kontrak 6 bln', capacity: 150, perWeek: 2,
    feats: ['Jemput 2×/minggu (150 kg)', 'Kitchen Bin dipinjamkan', 'Waste Intelligence', 'Saldo Jelantah potong tagihan', 'Laporan ESG bulanan · kontrak 6 bln'],
  },
  {
    id: 'grup', name: 'Grup', price: 1000000, short: 'Rp1 jt+', from: true,
    desc: 'Untuk brand multi-outlet & hotel yang butuh perbandingan antar-outlet.',
    meta: '3×/minggu · multi-outlet · account manager · kontrak 12 bln', contract: 'Bulanan · kontrak 12 bln', capacity: 9999, perWeek: 3,
    feats: ['Jemput 3×/minggu / kontrak', 'Kitchen Bin per outlet', 'Perbandingan antar-outlet', 'Sertifikat QC jelantah', 'Account manager · kontrak 12 bln'],
  },
]

export const rupiah = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID')
export const OIL_PRICE = 4000 // harga acuan contoh per liter (grade A, kalkulator)

export function estimate({ belanja = 0, liter = 0, kgDay = 0, jenis = 'Restoran' }) {
  const kgWeek = kgDay * 7
  let planId = 'jemput'
  if (kgWeek > 150 || jenis === 'Hotel') planId = 'grup'
  else if (belanja >= 15000000 || kgWeek > 60 || jenis === 'Katering' || jenis === 'Dapur SPPG') planId = 'hemat'
  const plan = plans.find((p) => p.id === planId)
  const saldo = liter * 4.3 * OIL_PRICE
  const potong = Math.min(saldo, plan.price * 0.7)
  const tagihan = plan.price - potong
  return { plan, saldo, potong, tagihan, hematLo: belanja * 0.01, hematHi: belanja * 0.03, capped: saldo > plan.price * 0.7 }
}

const Ctx = createContext(null)

export function OrderProvider({ children }) {
  const [order, setOrder] = useState({
    planId: 'hemat', trial: true,
    usaha: 'RM Padang Jaya', nib: '8120 0012 3456 7', pic: 'Rizal Effendi', wa: '812 3456 7890', email: 'owner@rmpadangjaya.id',
    alamat: 'Jl. Raya Gubeng No. 52, Gubeng, Surabaya', jam: '09.00 – 11.00', kg: 105, liter: 15, akses: 'Pick-up',
    surveyDay: 3, surveyTime: '09.00', pickupDays: ['Sel', 'Jum'],
    pay: 'qris', autoInvoice: true, agree: true, waReminder: true,
  })
  const set = (patch) => setOrder((o) => ({ ...o, ...patch }))
  return <Ctx.Provider value={{ order, set }}>{children}</Ctx.Provider>
}

export const useOrder = () => useContext(Ctx)
