import { createContext, useContext, useEffect, useState } from 'react'
export { plans, rupiah, estimate, OIL_PRICE, planById } from '../shared/plans.js'

const KEY = 'lestari-order-v2'
const EMPTY = {
  planId: 'hemat', trial: true,
  usaha: '', nib: '', pic: '', wa: '', email: '', password: '',
  alamat: '', jam: '09.00 – 11.00', kg: '', liter: '', akses: 'Pick-up',
  surveyDate: null, surveyTime: '09.00', pickupDays: ['Sel', 'Jum'],
  pay: 'qris', autoInvoice: true, agree: false, waReminder: true,
  result: null,
}

function load() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null')
    return saved ? { ...EMPTY, ...saved, password: '' } : EMPTY
  } catch { return EMPTY }
}

const Ctx = createContext(null)

export function OrderProvider({ children }) {
  const [order, setOrder] = useState(load)
  // Progres checkout tetap ada saat halaman dimuat ulang. Kata sandi tidak pernah disimpan di browser.
  useEffect(() => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ ...order, password: '' })) } catch { /* mode privat */ }
  }, [order])
  const set = (patch) => setOrder((o) => ({ ...o, ...patch }))
  const reset = () => setOrder({ ...EMPTY })
  return <Ctx.Provider value={{ order, set, reset }}>{children}</Ctx.Provider>
}

export const useOrder = () => useContext(Ctx)
