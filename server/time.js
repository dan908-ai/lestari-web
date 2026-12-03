// Semua aturan jadwal memakai Waktu Indonesia Barat (UTC+7), apa pun zona waktu server.
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000
const ID_DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const ID_MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

export const now = () => new Date(Date.now())

/** Tanggal hari ini di WIB sebagai 'YYYY-MM-DD'. */
export function todayWIB(d = now()) {
  return new Date(d.getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10)
}

export function addDays(iso, n) {
  const t = Date.parse(iso + 'T00:00:00Z') + n * DAY_MS
  return new Date(t).toISOString().slice(0, 10)
}

/** 'Sen'..'Min' untuk tanggal ISO. */
export function dayKey(iso) {
  return ID_DAYS[new Date(iso + 'T00:00:00Z').getUTCDay()]
}

export function isValidISODate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const d = new Date(iso + 'T00:00:00Z')
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso
}

/** Batas ubah/skip jemput: H-1 pukul 12.00 WIB. */
export function changeDeadline(pickupISO) {
  const prev = addDays(pickupISO, -1)
  return new Date(Date.parse(prev + 'T12:00:00Z') - WIB_OFFSET_MS)
}

export function canChange(pickupISO, at = now()) {
  return at.getTime() < changeDeadline(pickupISO).getTime()
}

export function monthKey(iso) { return iso.slice(0, 7) }

export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number)
  return `${ID_MONTHS[m - 1]} ${y}`
}

export function fmtDateLong(iso) {
  const d = new Date(iso + 'T00:00:00Z')
  const full = { Min: 'Minggu', Sen: 'Senin', Sel: 'Selasa', Rab: 'Rabu', Kam: 'Kamis', Jum: 'Jumat', Sab: 'Sabtu' }
  return `${full[dayKey(iso)]}, ${d.getUTCDate()} ${ID_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

export const DAY_MS_CONST = DAY_MS
