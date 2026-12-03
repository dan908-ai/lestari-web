// Klien API kecil: kirim cookie sesi, sertakan token CSRF, dan ubah error jadi pesan yang ramah.
function csrfToken() {
  const m = document.cookie.match(/(?:^|;\s*)lestari_csrf=([^;]+)/)
  return m ? decodeURIComponent(m[1]) : ''
}

export class ApiError extends Error {
  constructor(status, message, fields) { super(message); this.status = status; this.fields = fields || {} }
}

let csrfReady = null
async function ensureCsrf() {
  if (csrfToken()) return
  csrfReady ||= fetch('/api/health', { credentials: 'same-origin' }).catch(() => {}).finally(() => { csrfReady = null })
  await csrfReady
}

export async function api(path, { method = 'GET', body, signal } = {}) {
  const write = method !== 'GET'
  if (write) await ensureCsrf()
  let res
  try {
    res = await fetch(`/api${path}`, {
      method, signal, credentials: 'same-origin',
      headers: { Accept: 'application/json', ...(write ? { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken() } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new ApiError(0, 'Tidak bisa terhubung ke server. Periksa koneksi internetmu.')
  }
  const data = res.headers.get('content-type')?.includes('application/json') ? await res.json().catch(() => ({})) : {}
  if (!res.ok) {
    if (res.status === 401 && path.startsWith('/portal')) window.dispatchEvent(new Event('lestari:unauthorized'))
    throw new ApiError(res.status, data.error || 'Terjadi kesalahan. Coba lagi.', data.fields)
  }
  return data
}
