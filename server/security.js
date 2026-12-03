import crypto from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(crypto.scrypt)
const N = 16384, R = 8, P = 1, KEYLEN = 64

export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16)
  const key = await scrypt(pw.normalize('NFKC'), salt, KEYLEN, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 })
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${key.toString('base64')}`
}

export async function verifyPassword(pw, stored) {
  try {
    const [alg, n, r, p, saltB64, keyB64] = stored.split('$')
    if (alg !== 'scrypt') return false
    const expected = Buffer.from(keyB64, 'base64')
    const key = await scrypt(pw.normalize('NFKC'), Buffer.from(saltB64, 'base64'), expected.length, { N: Number(n), r: Number(r), p: Number(p), maxmem: 64 * 1024 * 1024 })
    return crypto.timingSafeEqual(key, expected)
  } catch {
    return false
  }
}

// Hash tiruan supaya waktu respons login sama walau email tidak terdaftar (mencegah enumerasi akun).
let dummy
export async function dummyVerify(pw) {
  dummy ||= await hashPassword('lestari-dummy-password')
  await verifyPassword(pw, dummy)
  return false
}

export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url')
export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex')

export const SESSION_COOKIE = 'lestari_sid'
export const CSRF_COOKIE = 'lestari_csrf'
export const SESSION_DAYS = 7

// HTTPS diasumsikan di produksi. INSECURE_LOCAL=1 hanya untuk mencoba build produksi di http://localhost.
export const isProd = () => (process.env.NODE_ENV === 'production' || !!process.env.VERCEL) && process.env.INSECURE_LOCAL !== '1'

export function cookieOpts(httpOnly = true) {
  return { httpOnly, secure: isProd(), sameSite: 'lax', path: '/' }
}

/** Double-submit CSRF: cookie (bisa dibaca JS di origin kita) harus sama dengan header X-CSRF-Token. */
export function ensureCsrfCookie(req, res, next) {
  if (!req.cookies?.[CSRF_COOKIE]) {
    const t = randomToken(24)
    res.cookie(CSRF_COOKIE, t, { ...cookieOpts(false), maxAge: SESSION_DAYS * 864e5 })
    req.cookies[CSRF_COOKIE] = t
  }
  next()
}

export function requireCsrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  // Tolak permintaan lintas situs berdasarkan header Origin bila ada.
  const origin = req.get('origin')
  if (origin) {
    let host
    try { host = new URL(origin).host } catch { host = '' }
    const allowed = new Set([req.get('host'), ...(process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)])
    if (!allowed.has(host)) return res.status(403).json({ error: 'Permintaan ditolak (origin tidak dikenal).' })
  }
  const cookie = req.cookies?.[CSRF_COOKIE]
  const header = req.get('x-csrf-token')
  if (!cookie || !header || cookie.length !== header.length || !crypto.timingSafeEqual(Buffer.from(cookie), Buffer.from(header))) {
    return res.status(403).json({ error: 'Sesi formulir kedaluwarsa. Muat ulang halaman lalu coba lagi.' })
  }
  next()
}

/** Cegah CSV injection saat data diekspor dan dibuka di Excel. */
export function csvCell(v) {
  let s = v == null ? '' : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
