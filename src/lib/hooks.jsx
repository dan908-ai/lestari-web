import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { api } from './api.js'

/* ---------------- Auth ---------------- */
const AuthCtx = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined) // undefined = sedang dicek
  const [loggedOut, setLoggedOut] = useState(false) // keluar sengaja: jangan kembali ke halaman terakhir
  const refresh = useCallback(async () => {
    try { setUser((await api('/me')).user) } catch { setUser(null) }
  }, [])
  useEffect(() => { refresh() }, [refresh])
  useEffect(() => {
    const onUnauth = () => setUser(null)
    window.addEventListener('lestari:unauthorized', onUnauth)
    return () => window.removeEventListener('lestari:unauthorized', onUnauth)
  }, [])
  const login = async (email, password) => { await api('/auth/login', { method: 'POST', body: { email, password } }); setLoggedOut(false); await refresh() }
  const logout = async () => { try { await api('/auth/logout', { method: 'POST' }) } finally { setLoggedOut(true); setUser(null) } }
  return <AuthCtx.Provider value={{ user, refresh, login, logout, loggedOut }}>{children}</AuthCtx.Provider>
}
export const useAuth = () => useContext(AuthCtx)

/* ---------------- Data fetching ---------------- */
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const [tick, setTick] = useState(0)
  const first = useRef(true)
  useEffect(() => {
    const ctrl = new AbortController()
    // Saat memuat ulang, data lama tetap tampil (tanpa kedip) sampai data baru datang.
    setState((s) => ({ ...s, loading: true, error: null }))
    api(path, { signal: ctrl.signal })
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => { if (error.name !== 'AbortError') setState((s) => ({ ...s, error, loading: false })) })
    first.current = false
    return () => ctrl.abort()
  }, [path, tick])
  const reload = useCallback(() => setTick((t) => t + 1), [])
  return { ...state, reload }
}

/* ---------------- Toast ---------------- */
const ToastCtx = createContext(() => {})
export function ToastProvider({ children }) {
  const [t, setT] = useState(null)
  const timer = useRef()
  const show = useCallback((msg, kind = 'ok') => {
    clearTimeout(timer.current)
    setT({ msg, kind, id: Date.now() })
    timer.current = setTimeout(() => setT(null), 3200)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div aria-live="polite" role="status" className="toast-region">
        {t && <div key={t.id} className={`toast${t.kind === 'err' ? ' err' : ''}`}>{t.msg}</div>}
      </div>
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

/* ---------------- Util ---------------- */
export function useDocTitle(title) {
  useEffect(() => { document.title = title ? `${title} · Lestari` : 'Lestari · Sisa dapur jadi data, jelantah jadi uang' }, [title])
}

const ID_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const ID_MONTHS_FULL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const ID_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
export function fmtDate(iso, { full = false, weekday = true, year = false } = {}) {
  if (!iso) return '—'
  const d = new Date(iso + 'T00:00:00Z')
  const parts = []
  if (weekday) parts.push((full ? ID_DAYS[d.getUTCDay()] : ID_DAYS[d.getUTCDay()].slice(0, 3)) + ',')
  parts.push(d.getUTCDate(), full ? ID_MONTHS_FULL[d.getUTCMonth()] : ID_MONTHS[d.getUTCMonth()])
  if (year) parts.push(d.getUTCFullYear())
  return parts.join(' ')
}
export const fmtDeadline = (isoTs) => {
  const d = new Date(new Date(isoTs).getTime() + 7 * 3600e3)
  return `${ID_DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${ID_MONTHS[d.getUTCMonth()]}, ${String(d.getUTCHours()).padStart(2, '0')}.${String(d.getUTCMinutes()).padStart(2, '0')} WIB`
}
