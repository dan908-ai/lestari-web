import { planById, OIL_PRICES, MAX_DEDUCTION, WASTE_CATS, DAYFULL } from '../shared/plans.js'
import { todayWIB, addDays, dayKey, monthKey, monthLabel } from './time.js'

const n = (v) => Number(v || 0)
const r1 = (v) => Math.round(v * 10) / 10

export async function getBusiness(q, accountId) {
  const [b] = await q('SELECT * FROM businesses WHERE account_id = $1', [accountId])
  return b || null
}

export const pickupDaysOf = (b) => b.pickup_days.split(',').filter(Boolean)

export function firstPickupDate(fromISO, days) {
  for (let i = 0; i < 14; i++) {
    const d = addDays(fromISO, i)
    if (days.includes(dayKey(d))) return d
  }
  return null
}

/** Pastikan jadwal jemput rutin tersedia sampai 5 minggu ke depan (idempoten). */
export async function ensurePickups(q, b) {
  const days = pickupDaysOf(b)
  const today = todayWIB()
  const [{ survey }] = await q('SELECT min(date)::text AS survey FROM surveys WHERE business_id = $1', [b.id])
  // Jemput rutin dimulai 2 hari setelah survei (waktu pemasangan Kitchen Bin).
  const start = survey ? addDays(survey, 2) : today
  let from = start > today ? start : today
  const until = addDays(today, 35)
  const dates = []
  for (let d = from; d <= until; d = addDays(d, 1)) if (days.includes(dayKey(d))) dates.push(d)
  if (!dates.length) return
  // Jemput hari Selasa/pertama minggu itu membawa jelantah juga.
  const values = dates.map((d, i) => `($1, '${d}'::date, '${dayKey(d) === days[0] ? 'fw+oil' : 'fw'}')`).join(',')
  await q(`INSERT INTO pickups (business_id, date, kind) VALUES ${values} ON CONFLICT (business_id, date) WHERE NOT is_extra DO NOTHING`, [b.id])
}

export async function oilBalance(q, businessId, beforeISO = '9999-12-31') {
  const [{ earned }] = await q('SELECT coalesce(sum(liter * price_per_l), 0) AS earned FROM oil_deposits WHERE business_id = $1 AND date < $2', [businessId, beforeISO])
  const [{ used }] = await q('SELECT coalesce(sum(oil_deduction), 0) AS used FROM invoices WHERE business_id = $1', [businessId])
  return Math.max(0, Math.round(n(earned) - n(used)))
}

/** Terbitkan invoice bulanan yang sudah jatuh waktunya (idempoten). */
export async function ensureInvoices(q, b) {
  const plan = planById(b.plan_id)
  const startISO = iso(b.trial && b.trial_ends ? b.trial_ends : b.started_on)
  const today = todayWIB()
  if (startISO > today) return
  let m = monthKey(startISO)
  const end = monthKey(today)
  const existing = new Set((await q('SELECT period FROM invoices WHERE business_id = $1', [b.id])).map((r) => r.period))
  while (m <= end) {
    if (!existing.has(m)) {
      const issued = m === monthKey(startISO) ? startISO : `${m}-01`
      const saldo = await oilBalance(q, b.id, issued)
      const deduction = b.auto_deduct ? Math.min(saldo, Math.round(plan.price * MAX_DEDUCTION)) : 0
      await q(
        `INSERT INTO invoices (business_id, number, period, plan_label, plan_amount, oil_deduction, total, status, due_date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'unpaid', $8)`,
        [b.id, `INV-${m.replace('-', '')}-${b.id.slice(0, 4).toUpperCase()}`, m, `Paket ${plan.name}`, plan.price, deduction, plan.price - deduction, addDays(issued, 4)],
      )
    }
    const [y, mo] = m.split('-').map(Number)
    m = mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`
  }
}

/* ---------------- Waste Intelligence (dihitung dari data timbangan) ---------------- */
export async function wasteAnalytics(q, businessId, days) {
  const today = todayWIB()
  const from = addDays(today, -(days - 1))
  const rows = await q(
    `SELECT to_char(ts AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS d,
            extract(hour FROM ts AT TIME ZONE 'Asia/Jakarta')::int AS h,
            category, kg
     FROM waste_logs WHERE business_id = $1 AND ts >= ($2::date - interval '7 hours') ORDER BY ts`,
    [businessId, addDays(from, -days)], // ambil juga periode sebelumnya untuk perbandingan
  )
  const cur = rows.filter((r) => r.d >= from)
  const prev = rows.filter((r) => r.d < from)
  const total = cur.reduce((a, r) => a + n(r.kg), 0)
  const prevTotal = prev.reduce((a, r) => a + n(r.kg), 0)

  const daily = []
  for (let d = from; d <= today; d = addDays(d, 1)) {
    const v = WASTE_CATS.map((c) => r1(cur.filter((r) => r.d === d && r.category === c).reduce((a, r) => a + n(r.kg), 0)))
    daily.push({ date: d, values: v })
  }
  const composition = WASTE_CATS.map((c) => {
    const kg = cur.filter((r) => r.category === c).reduce((a, r) => a + n(r.kg), 0)
    return { category: c, kg: Math.round(kg), pct: total ? Math.round((kg / total) * 100) : 0 }
  })
  // Heatmap: hari (Sen..Min) × jam (blok 2 jam 07–21)
  const order = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
  const hours = [7, 9, 11, 13, 15, 17, 19, 21]
  const grid = order.map(() => hours.map(() => 0))
  for (const r of cur) {
    const di = order.indexOf(dayKey(r.d))
    const hi = hours.findIndex((h, i) => r.h >= h && (i === hours.length - 1 || r.h < hours[i + 1]))
    if (di >= 0 && hi >= 0) grid[di][hi] += n(r.kg)
  }
  const gmax = Math.max(1, ...grid.flat())
  const heat = grid.map((row) => row.map((v) => Math.round((v / gmax) * 100) / 100))

  return { range: days, total: Math.round(total), change: prevTotal ? Math.round(((total - prevTotal) / prevTotal) * 100) : null, daily, composition, heat, heatDays: order, heatHours: hours.map((h) => String(h).padStart(2, '0')), insights: insightsFrom(cur, prev, order) }
}

function insightsFrom(cur, prev, order) {
  const out = []
  if (!cur.length) return out
  const by = (rows, pred) => rows.filter(pred).reduce((a, r) => a + n(r.kg), 0)
  // 1. Hari dengan sisa piring tertinggi
  const plate = order.map((d) => ({ d, kg: by(cur, (r) => r.category === 'Sisa piring' && dayKey(r.d) === d) }))
  const avgPlate = plate.reduce((a, x) => a + x.kg, 0) / 7
  const top = [...plate].sort((a, b) => b.kg - a.kg).slice(0, 2).filter((x) => x.kg > avgPlate * 1.15)
  if (top.length) {
    const ratio = Math.round((top.reduce((a, x) => a + x.kg, 0) / top.length / Math.max(avgPlate, 0.01)) * 10) / 10
    out.push({
      title: `Kurangi porsi nasi ${top.map((x) => DAYFULL[x.d]).join('–')} 10%`,
      detail: `Sisa piring di hari itu ${String(ratio).replace('.', ',')}× rata-rata harian.`,
      impact: `Potensi berkurang ± ${Math.round(top.reduce((a, x) => a + x.kg, 0) * 0.1)} kg pada periode yang sama`,
    })
  }
  // 2. Masakan berlebih menumpuk di malam hari
  const over = by(cur, (r) => r.category === 'Masakan berlebih')
  const overLate = by(cur, (r) => r.category === 'Masakan berlebih' && r.h >= 19)
  if (over > 0 && overLate / over > 0.35) {
    out.push({
      title: 'Masak batch kedua lebih kecil setelah 17.00',
      detail: `${Math.round((overLate / over) * 100)}% masakan berlebih dibuang setelah pukul 19.00.`,
      impact: `± ${Math.round(overLate)} kg bisa dicegah`,
    })
  }
  // 3. Bahan rusak naik dibanding periode sebelumnya
  const spoil = by(cur, (r) => r.category === 'Bahan rusak')
  const spoilPrev = by(prev, (r) => r.category === 'Bahan rusak')
  if (spoilPrev > 0 && spoil > spoilPrev * 1.1) {
    out.push({ title: 'Cek suhu chiller & urutan stok (FIFO)', detail: `Bahan rusak naik ${Math.round(((spoil - spoilPrev) / spoilPrev) * 100)}% dari periode sebelumnya.`, impact: 'Perlu dicek tim dapur' })
  } else if (spoilPrev > 0 && spoil < spoilPrev * 0.9) {
    out.push({ title: 'Bahan rusak sudah turun', detail: `Turun ${Math.round(((spoilPrev - spoil) / spoilPrev) * 100)}% dari periode sebelumnya. Pertahankan pola belanja ini.`, impact: 'Tidak perlu tindakan' })
  }
  return out
}

export function serializePickup(p) {
  const date = p.date instanceof Date ? p.date.toISOString().slice(0, 10) : String(p.date).slice(0, 10)
  return {
    id: p.id, date, kind: p.kind, status: p.status, extraKg: p.extra_kg, skipReason: p.skip_reason,
    kg: p.kg == null ? null : n(p.kg), liter: p.liter == null ? null : n(p.liter), grade: p.grade, driver: p.driver, isExtra: p.is_extra,
  }
}

export const iso = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : d == null ? null : String(d).slice(0, 10))

export { OIL_PRICES, monthLabel }
