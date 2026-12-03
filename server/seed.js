// Akun demo dengan data 90 hari yang selalu relatif terhadap hari ini.
// Bila data demo sudah basi (> 2 hari), demo dibuat ulang otomatis — sekaligus membersihkan perubahan pengunjung.
import { hashPassword } from './security.js'
import { todayWIB, addDays, dayKey } from './time.js'
import { ensurePickups, ensureInvoices } from './domain.js'
import { OIL_PRICES } from '../shared/plans.js'

export const DEMO_EMAIL = 'demo@lestari.id'
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'LestariDemo2026'

function rng(seed) {
  let s = seed >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
}

export async function seedDemo(db) {
  const today = todayWIB()
  const [acc] = await db.query('SELECT a.id, (SELECT max(ts) FROM waste_logs w JOIN businesses b ON b.id = w.business_id WHERE b.account_id = a.id) AS last FROM accounts a WHERE lower(email) = $1', [DEMO_EMAIL])
  if (acc) {
    const fresh = acc.last && Date.now() - new Date(acc.last).getTime() < 2 * 864e5
    if (fresh) return
    await db.query('DELETE FROM accounts WHERE id = $1', [acc.id])
  }

  const hash = await hashPassword(DEMO_PASSWORD)
  await db.tx(async ({ query: q }) => {
    const [a] = await q(`INSERT INTO accounts (email, password_hash, name, is_demo) VALUES ($1, $2, 'Rizal Effendi', true) RETURNING id`, [DEMO_EMAIL, hash])
    const started = addDays(today, -100)
    const trialEnds = addDays(started, 30)
    const [b] = await q(
      `INSERT INTO businesses (account_id, name, nib, wa, invoice_email, plan_id, trial, started_on, trial_ends, pickup_days)
       VALUES ($1, 'RM Padang Jaya', '8120001234567', '81234567890', 'demo@lestari.id', 'hemat', true, $2, $3, 'Sel,Jum') RETURNING *`,
      [a.id, started, trialEnds],
    )
    await q(`INSERT INTO outlets (business_id, name, address, unload_window, access, est_kg_week, est_liter_week, bin_code, bin_status)
             VALUES ($1, 'Dapur Gubeng', 'Jl. Raya Gubeng No. 52, Gubeng, Surabaya', '09.00 – 11.00', 'Pick-up', 105, 15, 'KB-0192', 'online')`, [b.id])
    await q(`INSERT INTO surveys (business_id, date, time, status) VALUES ($1, $2, '09.00', 'done')`, [b.id, addDays(started, -3)])

    // Log timbangan Kitchen Bin: 90 hari, pola nyata (puncak siang & malam, Senin–Selasa lebih tinggi;
    // 30 hari terakhir sisa piring Senin–Selasa turun setelah porsi diatur).
    const rand = rng(2026)
    const logs = []
    for (let i = 89; i >= 0; i--) {
      const d = addDays(today, -i)
      const dk = dayKey(d)
      const heavy = dk === 'Sen' || dk === 'Sel'
      const improved = i < 30
      const plan = [
        ['Sisa piring', (6 + rand() * 2.5) * (heavy ? (improved ? 1.45 : 1.9) : 1), [13, 14, 20, 21]],
        ['Masakan berlebih', 3 + rand() * 2.2, [15, 20, 21]],
        ['Bahan rusak', (0.9 + rand() * 1.1) * (improved ? 0.8 : 1), [9, 10]],
        ['Lainnya', 0.5 + rand() * 0.6, [11, 17]],
      ]
      for (const [cat, total, hours] of plan) {
        const parts = hours.length
        for (const h of hours) {
          if (i === 0 && h > 10) continue // hari ini baru sampai pagi
          const kg = Math.round((total / parts) * (0.7 + rand() * 0.6) * 10) / 10
          const min = Math.floor(rand() * 59)
          logs.push(`('${b.id}', ('${d} ${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}:00+07')::timestamptz, '${cat}', ${kg})`)
        }
      }
    }
    for (let i = 0; i < logs.length; i += 500) await q(`INSERT INTO waste_logs (business_id, ts, category, kg) VALUES ${logs.slice(i, i + 500).join(',')}`)

    // Riwayat jemput + setoran jelantah
    const drivers = ['Andi', 'Bagus', 'Andi', 'Sigit']
    let batchNo = 1
    let skipDone = false
    for (let d = addDays(started, 2); d < today; d = addDays(d, 1)) {
      const dk = dayKey(d)
      if (dk !== 'Sel' && dk !== 'Jum') continue
      const oil = dk === 'Sel'
      if (!skipDone && d >= addDays(today, -28)) {
        skipDone = true
        await q(`INSERT INTO pickups (business_id, date, kind, status, skip_reason) VALUES ($1, $2, $3, 'skipped', 'Tutup sementara')`, [b.id, d, oil ? 'fw+oil' : 'fw'])
        continue
      }
      const kg = Math.round((30 + rand() * 16) * 10) / 10
      const liter = oil ? Math.round(10 + rand() * 7) : null
      const grade = oil ? (rand() < 0.85 ? 'A' : 'B') : (rand() < 0.8 ? 'A' : 'B')
      await q(`INSERT INTO pickups (business_id, date, kind, status, kg, liter, grade, driver) VALUES ($1, $2, $3, 'done', $4, $5, $6, $7)`,
        [b.id, d, oil ? 'fw+oil' : 'fw', kg, liter, grade, drivers[batchNo % drivers.length]])
      if (oil) {
        const [, mm, dd] = d.split('-')
        await q(`INSERT INTO oil_deposits (business_id, date, liter, grade, price_per_l, batch, seal) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [b.id, d, liter, grade, OIL_PRICES[grade], `UCO-${mm}${dd}-${String((batchNo % 9) + 1).padStart(2, '0')}`, `#A-${4400 + batchNo}`])
      }
      batchNo++
    }
    await ensurePickups(q, b)
    await ensureInvoices(q, b)
    // Invoice lama dianggap lunas; yang terbaru menunggu pembayaran.
    await q(`UPDATE invoices SET status = 'paid', paid_at = (due_date - 2)::timestamptz
             WHERE business_id = $1 AND period < (SELECT max(period) FROM invoices WHERE business_id = $1)`, [b.id])
    await q(`INSERT INTO team_invites (business_id, email, role) VALUES ($1, 'keuangan@rmpadangjaya.id', 'Keuangan')`, [b.id])
  })
}
