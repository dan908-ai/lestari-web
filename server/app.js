import express from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import compression from 'compression'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { getDb } from './db.js'
import {
  hashPassword, verifyPassword, dummyVerify, randomToken, sha256, cookieOpts,
  SESSION_COOKIE, CSRF_COOKIE, SESSION_DAYS, ensureCsrfCookie, requireCsrf, csvCell, isProd,
} from './security.js'
import { planById, DAYS, SURVEY_TIMES, WASTE_CATS, OIL_PRICES, MAX_DEDUCTION } from '../shared/plans.js'
import { todayWIB, addDays, dayKey, canChange, changeDeadline, monthKey, monthLabel, now } from './time.js'
import { getBusiness, ensurePickups, ensureInvoices, oilBalance, wasteAnalytics, serializePickup, pickupDaysOf, firstPickupDate, iso } from './domain.js'
import { DEMO_EMAIL } from './seed.js'

const SLOT_CAPACITY = 2
const MAX_FAILED = 5
const LOCK_MINUTES = 15

const LIMIT_SCALE = Number(process.env.RATE_LIMIT_SCALE || 1) // hanya untuk pengujian otomatis
const limiter = (windowMin, limit, message) => rateLimit({
  windowMs: windowMin * 60 * 1000, limit: limit * LIMIT_SCALE, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { error: message },
})

class HttpError extends Error {
  constructor(status, message, fields) { super(message); this.status = status; this.fields = fields }
}
const fail = (status, message, fields) => { throw new HttpError(status, message, fields) }

/* ---------------- Skema validasi ---------------- */
const trimmed = (min, max, msg) => z.string().trim().min(min, msg).max(max, `Maksimal ${max} karakter.`)
const email = z.string().trim().toLowerCase().max(160).email('Masukkan email yang valid.')
const waNumber = z.string().transform((s) => s.replace(/\D/g, '').replace(/^(62|0)/, '')).pipe(z.string().regex(/^8\d{7,12}$/, 'Nomor WhatsApp tidak valid (contoh: 812 3456 7890).'))
const password = z.string().min(8, 'Kata sandi minimal 8 karakter.').max(128).regex(/[A-Za-z]/, 'Kata sandi harus berisi huruf.').regex(/\d/, 'Kata sandi harus berisi angka.')
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal tidak valid.')
const uuid = z.string().uuid('ID tidak valid.')

const loginSchema = z.object({ email, password: z.string().min(1, 'Masukkan kata sandi.').max(128) })
const orderSchema = z.object({
  planId: z.enum(['jemput', 'hemat', 'grup']),
  trial: z.boolean(),
  usaha: trimmed(2, 80, 'Isi nama usaha.'),
  nib: z.string().trim().max(20).regex(/^[\d\s]*$/, 'NIB hanya berisi angka.').optional().default(''),
  pic: trimmed(2, 80, 'Isi nama penanggung jawab.'),
  wa: waNumber,
  email,
  password,
  alamat: trimmed(8, 200, 'Isi alamat outlet yang lengkap.'),
  jam: trimmed(3, 40, 'Isi jam bongkar.'),
  kg: z.coerce.number().min(0, 'Tidak boleh negatif.').max(5000),
  liter: z.coerce.number().min(0, 'Tidak boleh negatif.').max(2000),
  akses: z.enum(['Motor', 'Pick-up', 'Truk kecil']),
  surveyDate: isoDate,
  surveyTime: z.enum(SURVEY_TIMES),
  pickupDays: z.array(z.enum(DAYS)).min(1, 'Pilih minimal satu hari jemput.').max(6),
  pay: z.enum(['qris', 'va', 'card']),
  autoInvoice: z.boolean().default(true),
  waReminder: z.boolean().default(true),
  agree: z.literal(true, { message: 'Setujui Syarat Layanan untuk melanjutkan.' }),
})
const leadSchema = z.object({
  name: trimmed(2, 80, 'Isi nama kamu.'),
  business: trimmed(2, 80, 'Isi nama usaha.'),
  wa: waNumber,
  kind: z.enum(['survei', 'kalkulator', 'kontak']),
  message: z.string().trim().max(600).optional().default(''),
  website: z.string().max(0, 'Spam terdeteksi.').optional(), // honeypot
})

/* ---------------- Sesi ---------------- */
async function createSession(res, req, accountId) {
  const db = await getDb()
  const token = randomToken(32)
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5)
  await db.query('INSERT INTO sessions (token_hash, account_id, expires_at, user_agent) VALUES ($1, $2, $3, $4)', [sha256(token), accountId, expires, (req.get('user-agent') || '').slice(0, 200)])
  res.cookie(SESSION_COOKIE, token, { ...cookieOpts(true), maxAge: SESSION_DAYS * 864e5 })
  // CSRF token baru setiap login (mencegah fiksasi token).
  res.cookie(CSRF_COOKIE, randomToken(24), { ...cookieOpts(false), maxAge: SESSION_DAYS * 864e5 })
}

async function loadSession(req, _res, next) {
  const token = req.cookies?.[SESSION_COOKIE]
  if (!token || token.length > 100) return next()
  const db = await getDb()
  const [row] = await db.query(
    `SELECT s.token_hash, s.expires_at, a.id, a.email, a.name, a.role, a.is_demo
     FROM sessions s JOIN accounts a ON a.id = s.account_id WHERE s.token_hash = $1`, [sha256(token)])
  if (!row) return next()
  if (new Date(row.expires_at) < new Date()) {
    await db.query('DELETE FROM sessions WHERE token_hash = $1', [row.token_hash])
    return next()
  }
  req.user = { id: row.id, email: row.email, name: row.name, role: row.role, isDemo: row.is_demo }
  req.sessionHash = row.token_hash
  next()
}

const requireAuth = (req, _res, next) => (req.user ? next() : next(new HttpError(401, 'Silakan masuk terlebih dahulu.')))

async function withBusiness(req, _res, next) {
  const db = await getDb()
  const b = await getBusiness(db.query, req.user.id)
  if (!b) return next(new HttpError(404, 'Data usaha tidak ditemukan.'))
  req.biz = b
  next()
}

/* ---------------- Ketersediaan survei ---------------- */
async function availability(db) {
  const today = todayWIB()
  const from = addDays(today, 1)
  const to = addDays(today, 21)
  const booked = await db.query(`SELECT date::text AS d, time, count(*)::int AS c FROM surveys WHERE date BETWEEN $1 AND $2 AND status = 'scheduled' GROUP BY 1, 2`, [from, to])
  const key = Object.fromEntries(booked.map((r) => [`${r.d}|${r.time}`, r.c]))
  const days = []
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (dayKey(d) === 'Min') { days.push({ date: d, closed: true, slots: [] }); continue }
    days.push({ date: d, closed: false, slots: SURVEY_TIMES.map((t) => ({ time: t, left: Math.max(0, SLOT_CAPACITY - (key[`${d}|${t}`] || 0)) })) })
  }
  return days
}

/* ---------------- Aplikasi ---------------- */
export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:'],
        fontSrc: ["'self'"], connectSrc: ["'self'"], frameAncestors: ["'none'"], formAction: ["'self'"], baseUri: ["'self'"], objectSrc: ["'none'"],
        upgradeInsecureRequests: isProd() ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
    hsts: isProd() ? { maxAge: 63072000, includeSubDomains: true, preload: true } : false,
  }))
  app.use(helmet.permittedCrossDomainPolicies())
  app.use((_, res, next) => { res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()'); next() })
  app.use(compression())

  const api = express.Router()
  api.use(express.json({ limit: '20kb' }))
  api.use(cookieParser())
  api.use((_, res, next) => { res.setHeader('Cache-Control', 'no-store'); next() })
  api.use(ensureCsrfCookie)
  api.use(requireCsrf)
  api.use(limiter(1, 120, 'Terlalu banyak permintaan. Coba lagi sebentar.'))
  api.use(loadSession)

  api.get('/health', async (_req, res) => {
    const db = await getDb()
    res.json({ ok: true, db: db.kind })
  })

  api.get('/me', async (req, res) => {
    if (!req.user) return res.json({ user: null })
    const db = await getDb()
    const b = await getBusiness(db.query, req.user.id)
    res.json({ user: { ...req.user, business: b ? { name: b.name, planId: b.plan_id, planName: planById(b.plan_id).name } : null } })
  })

  /* ---- Auth ---- */
  api.post('/auth/login', limiter(15, 20, 'Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.'), async (req, res) => {
    const { email: em, password: pw } = loginSchema.parse(req.body)
    const db = await getDb()
    const [acc] = await db.query('SELECT * FROM accounts WHERE lower(email) = $1', [em])
    if (!acc) { await dummyVerify(pw); fail(401, 'Email atau kata sandi salah.') }
    if (acc.locked_until && new Date(acc.locked_until) > new Date()) {
      const mins = Math.ceil((new Date(acc.locked_until) - Date.now()) / 60000)
      fail(423, `Akun dikunci sementara karena terlalu banyak percobaan. Coba lagi dalam ${mins} menit.`)
    }
    const ok = await verifyPassword(pw, acc.password_hash)
    if (!ok) {
      const failed = acc.failed_logins + 1
      const lock = failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60000) : null
      await db.query('UPDATE accounts SET failed_logins = $2, locked_until = $3 WHERE id = $1', [acc.id, lock ? 0 : failed, lock])
      fail(401, lock ? `Akun dikunci ${LOCK_MINUTES} menit setelah ${MAX_FAILED} percobaan gagal.` : 'Email atau kata sandi salah.')
    }
    await db.query('UPDATE accounts SET failed_logins = 0, locked_until = NULL WHERE id = $1', [acc.id])
    if (req.sessionHash) await db.query('DELETE FROM sessions WHERE token_hash = $1', [req.sessionHash])
    await db.query('DELETE FROM sessions WHERE account_id = $1 AND expires_at < now()', [acc.id])
    await createSession(res, req, acc.id)
    res.json({ ok: true })
  })

  api.post('/auth/logout', async (req, res) => {
    if (req.sessionHash) {
      const db = await getDb()
      await db.query('DELETE FROM sessions WHERE token_hash = $1', [req.sessionHash])
    }
    res.clearCookie(SESSION_COOKIE, cookieOpts(true))
    res.json({ ok: true })
  })

  /* ---- Publik ---- */
  api.get('/availability', async (_req, res) => {
    res.json({ days: await availability(await getDb()) })
  })

  api.post('/leads', limiter(60, 8, 'Terlalu banyak pesan dari jaringanmu. Coba lagi nanti.'), async (req, res) => {
    const data = leadSchema.parse(req.body)
    const db = await getDb()
    await db.query('INSERT INTO leads (name, business, wa, kind, message) VALUES ($1, $2, $3, $4, $5)', [data.name, data.business, data.wa, data.kind, data.message])
    res.status(201).json({ ok: true })
  })

  api.post('/orders', limiter(60, 6, 'Terlalu banyak pendaftaran dari jaringanmu. Coba lagi nanti.'), async (req, res) => {
    const o = orderSchema.parse(req.body)
    const plan = planById(o.planId)
    if (o.pickupDays.length !== plan.perWeek) fail(400, `Paket ${plan.name} mencakup ${plan.perWeek} hari jemput per minggu.`, { pickupDays: `Pilih tepat ${plan.perWeek} hari.` })
    const db = await getDb()
    const days = await availability(db)
    const day = days.find((d) => d.date === o.surveyDate)
    const slot = day?.slots.find((s) => s.time === o.surveyTime)
    if (!day || day.closed || !slot) fail(400, 'Tanggal survei di luar jadwal yang tersedia.', { surveyDate: 'Pilih tanggal lain.' })
    if (slot.left <= 0) fail(409, 'Slot survei ini baru saja penuh. Pilih jam lain.', { surveyTime: 'Slot penuh.' })
    const [exists] = await db.query('SELECT 1 FROM accounts WHERE lower(email) = $1', [o.email])
    if (exists) fail(409, 'Email ini sudah terdaftar. Silakan masuk ke Portal Mitra.', { email: 'Email sudah terdaftar.' })

    const hash = await hashPassword(o.password)
    const result = await db.tx(async ({ query: q }) => {
      const [{ c }] = await q(`SELECT count(*)::int AS c FROM surveys WHERE date = $1 AND time = $2 AND status = 'scheduled'`, [o.surveyDate, o.surveyTime])
      if (c >= SLOT_CAPACITY) fail(409, 'Slot survei ini baru saja penuh. Pilih jam lain.', { surveyTime: 'Slot penuh.' })
      const [a] = await q('INSERT INTO accounts (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id', [o.email, hash, o.pic])
      const started = addDays(o.surveyDate, 2)
      const [b] = await q(
        `INSERT INTO businesses (account_id, name, nib, wa, invoice_email, plan_id, trial, started_on, trial_ends, pickup_days, wa_reminder, auto_invoice, pay_method)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *`,
        [a.id, o.usaha, o.nib.replace(/\s/g, '') || null, o.wa, o.email, o.planId, o.trial, started, o.trial ? addDays(started, 30) : null,
          DAYS.filter((d) => o.pickupDays.includes(d)).join(','), o.waReminder, o.autoInvoice, o.pay])
      await q(`INSERT INTO outlets (business_id, name, address, unload_window, access, est_kg_week, est_liter_week, bin_status)
               VALUES ($1, 'Outlet 1', $2, $3, $4, $5, $6, $7)`, [b.id, o.alamat, o.jam, o.akses, o.kg, o.liter, plan.bin ? 'pending' : 'none'])
      await q('INSERT INTO surveys (business_id, date, time) VALUES ($1, $2, $3)', [b.id, o.surveyDate, o.surveyTime])
      await ensurePickups(q, b)
      return { accountId: a.id, business: b }
    })
    await createSession(res, req, result.accountId)
    const b = result.business
    res.status(201).json({
      ok: true,
      business: b.name,
      plan: plan.name,
      trial: o.trial,
      survey: { date: o.surveyDate, time: o.surveyTime },
      firstPickup: firstPickupDate(addDays(o.surveyDate, 2), pickupDaysOf(b)),
      email: o.email,
    })
  })

  /* ---- Portal Mitra ---- */
  const portal = express.Router()
  portal.use(requireAuth, withBusiness)

  portal.get('/overview', async (req, res) => {
    const db = await getDb(); const q = db.query; const b = req.biz
    await ensurePickups(q, b); await ensureInvoices(q, b)
    const today = todayWIB()
    const from30 = addDays(today, -29)
    const sumWaste = async (from, to) => Number((await q(`SELECT coalesce(sum(kg),0) AS s FROM waste_logs WHERE business_id = $1 AND (ts AT TIME ZONE 'Asia/Jakarta')::date BETWEEN $2 AND $3`, [b.id, from, to]))[0].s)
    const waste30 = await sumWaste(from30, today)
    const wastePrev = await sumWaste(addDays(from30, -30), addDays(from30, -1))
    const [oil] = await q(`SELECT coalesce(sum(liter),0) AS l, coalesce(sum(liter) FILTER (WHERE grade = 'A'),0) AS a FROM oil_deposits WHERE business_id = $1 AND date >= $2`, [b.id, from30])
    const [diverted] = await q(`SELECT coalesce(sum(kg),0) AS kg FROM pickups WHERE business_id = $1 AND status = 'done' AND date >= $2`, [b.id, from30])
    const saldo = await oilBalance(q, b.id)
    const plan = planById(b.plan_id)
    const [unpaid] = await q(`SELECT * FROM invoices WHERE business_id = $1 AND status = 'unpaid' ORDER BY period DESC LIMIT 1`, [b.id])
    const [next] = await q(`SELECT * FROM pickups WHERE business_id = $1 AND date >= $2 AND status = 'scheduled' ORDER BY date LIMIT 1`, [b.id, today])
    const [survey] = await q('SELECT date::text AS date, time, status FROM surveys WHERE business_id = $1 ORDER BY date LIMIT 1', [b.id])
    const [outlet] = await q('SELECT bin_code, bin_status FROM outlets WHERE business_id = $1 LIMIT 1', [b.id])
    const [{ done }] = await q(`SELECT count(*)::int AS done FROM pickups WHERE business_id = $1 AND status = 'done'`, [b.id])
    const [{ inv }] = await q('SELECT count(*)::int AS inv FROM team_invites WHERE business_id = $1', [b.id])

    // 4 minggu terakhir per kategori
    const weeks = []
    for (let w = 3; w >= 0; w--) {
      const to = addDays(today, -w * 7); const from = addDays(to, -6)
      const rows = await q(`SELECT category, sum(kg) AS kg FROM waste_logs WHERE business_id = $1 AND (ts AT TIME ZONE 'Asia/Jakarta')::date BETWEEN $2 AND $3 GROUP BY 1`, [b.id, from, to])
      weeks.push({ from, to, values: WASTE_CATS.map((c) => Math.round(Number(rows.find((r) => r.category === c)?.kg || 0))) })
    }
    const analytics = await wasteAnalytics(q, b.id, 30)
    const surveyDone = survey?.status === 'done'
    res.json({
      name: req.user.name, business: b.name, plan: { id: plan.id, name: plan.name, price: plan.price }, isDemo: req.user.isDemo,
      trial: b.trial && b.trial_ends && iso(b.trial_ends) >= today ? { ends: iso(b.trial_ends) } : null,
      month: monthLabel(monthKey(today)),
      kpi: {
        wasteKg: Math.round(waste30), wasteChange: wastePrev ? Math.round(((waste30 - wastePrev) / wastePrev) * 100) : null,
        oilLiter: Math.round(Number(oil.l)), oilGradeA: Number(oil.l) ? Math.round((Number(oil.a) / Number(oil.l)) * 100) : null,
        saldo, saldoUsable: Math.min(saldo, Math.round(plan.price * MAX_DEDUCTION)),
        invoice: unpaid ? { id: unpaid.id, number: unpaid.number, total: unpaid.total, due: iso(unpaid.due_date) } : null,
        nextBill: plan.price - (b.auto_deduct ? Math.min(saldo, Math.round(plan.price * MAX_DEDUCTION)) : 0),
      },
      nextPickup: next ? { ...serializePickup(next), canChange: canChange(iso(next.date)), deadline: changeDeadline(iso(next.date)).toISOString() } : null,
      weeks,
      impact: { divertedKg: Math.round(Number(diverted.kg)), oilLiter: Math.round(Number(oil.l)) },
      insight: analytics.insights[0] || null,
      onboarding: [
        { key: 'survey', label: 'Survei dapur', date: survey?.date ?? null, time: survey?.time ?? null, done: surveyDone },
        { key: 'bin', label: plan.bin ? 'Kitchen Bin terpasang' : 'Tong & jeriken diantar', done: outlet?.bin_status === 'online' || (!plan.bin && surveyDone) },
        { key: 'pickup', label: 'Jemput pertama', done: done > 0 },
        { key: 'team', label: 'Undang tim', done: inv > 0 },
      ],
    })
  })

  portal.get('/waste', async (req, res) => {
    const range = [7, 30, 90].includes(Number(req.query.range)) ? Number(req.query.range) : 30
    const db = await getDb()
    res.json(await wasteAnalytics(db.query, req.biz.id, range))
  })

  portal.get('/pickups', async (req, res) => {
    const db = await getDb(); const q = db.query; const b = req.biz
    await ensurePickups(q, b)
    const today = todayWIB()
    const rows = await q('SELECT * FROM pickups WHERE business_id = $1 AND date BETWEEN $2 AND $3 ORDER BY date, is_extra', [b.id, addDays(today, -45), addDays(today, 35)])
    const items = rows.map((p) => {
      const s = serializePickup(p)
      return { ...s, canChange: s.date >= today && canChange(s.date), deadline: changeDeadline(s.date).toISOString() }
    })
    const [open] = await q(`SELECT created_at FROM service_requests WHERE business_id = $1 AND type = 'extra_pickup' AND status = 'open' ORDER BY created_at DESC LIMIT 1`, [b.id])
    res.json({ today, days: pickupDaysOf(b), window: b.pickup_window, items, extraRequested: !!open })
  })

  const skipSchema = z.object({ reason: z.enum(['Tutup sementara', 'Volume sedikit', 'Lainnya']).default('Lainnya') })
  const findChangeable = async (q, b, id, status) => {
    uuid.parse(id)
    const [p] = await q('SELECT * FROM pickups WHERE id = $1 AND business_id = $2', [id, b.id])
    if (!p) fail(404, 'Jadwal jemput tidak ditemukan.')
    if (p.status !== status) fail(409, 'Status jemput sudah berubah. Muat ulang halaman.')
    if (iso(p.date) < todayWIB() || !canChange(iso(p.date))) fail(409, 'Batas perubahan (H-1 pukul 12.00 WIB) sudah lewat.')
    return p
  }

  portal.post('/pickups/:id/skip', async (req, res) => {
    const { reason } = skipSchema.parse(req.body || {})
    const db = await getDb()
    const p = await findChangeable(db.query, req.biz, req.params.id, 'scheduled')
    await db.query(`UPDATE pickups SET status = 'skipped', skip_reason = $2, extra_kg = 0 WHERE id = $1`, [p.id, reason])
    res.json({ ok: true })
  })

  portal.post('/pickups/:id/unskip', async (req, res) => {
    const db = await getDb()
    const p = await findChangeable(db.query, req.biz, req.params.id, 'skipped')
    await db.query(`UPDATE pickups SET status = 'scheduled', skip_reason = NULL WHERE id = $1`, [p.id])
    res.json({ ok: true })
  })

  portal.post('/pickups/:id/volume', async (req, res) => {
    const { extraKg } = z.object({ extraKg: z.coerce.number().int().min(10).max(100) }).parse(req.body)
    const db = await getDb()
    const p = await findChangeable(db.query, req.biz, req.params.id, 'scheduled')
    if (p.extra_kg + extraKg > 200) fail(400, 'Tambahan volume maksimal 200 kg per jemputan. Ajukan jemput tambahan.')
    const [u] = await db.query('UPDATE pickups SET extra_kg = extra_kg + $2 WHERE id = $1 RETURNING extra_kg', [p.id, extraKg])
    res.json({ ok: true, extraKg: u.extra_kg })
  })

  portal.post('/requests', async (req, res) => {
    const { type, note } = z.object({ type: z.enum(['extra_pickup', 'withdraw', 'upgrade', 'manage']), note: z.string().trim().max(400).optional().default('') }).parse(req.body)
    const db = await getDb(); const b = req.biz
    if (type === 'withdraw') {
      const saldo = await oilBalance(db.query, b.id)
      if (saldo < 50000) fail(400, 'Pencairan minimal Rp50.000. Saldo saat ini dipakai untuk memotong tagihan berikutnya.')
    }
    if (type === 'upgrade' && b.plan_id === 'grup') fail(400, 'Kamu sudah di paket tertinggi.')
    const [dup] = await db.query(`SELECT 1 FROM service_requests WHERE business_id = $1 AND type = $2 AND status = 'open'`, [b.id, type])
    if (dup) fail(409, 'Permintaan serupa masih diproses tim Lestari.')
    await db.query('INSERT INTO service_requests (business_id, type, note) VALUES ($1, $2, $3)', [b.id, type, note])
    res.status(201).json({ ok: true })
  })

  portal.get('/oil', async (req, res) => {
    const db = await getDb(); const q = db.query; const b = req.biz
    const today = todayWIB()
    const from30 = addDays(today, -29)
    const rows = await q('SELECT * FROM oil_deposits WHERE business_id = $1 ORDER BY date DESC LIMIT 30', [b.id])
    const sum = (from, to) => rows.filter((r) => iso(r.date) >= from && iso(r.date) < to).reduce((a, r) => a + Number(r.liter), 0)
    const thisMonth = sum(from30, '9999'), lastMonth = sum(addDays(from30, -30), from30)
    const allL = rows.reduce((a, r) => a + Number(r.liter), 0)
    const aL = rows.filter((r) => r.grade === 'A').reduce((a, r) => a + Number(r.liter), 0)
    const [open] = await q(`SELECT 1 FROM service_requests WHERE business_id = $1 AND type = 'withdraw' AND status = 'open'`, [b.id])
    res.json({
      saldo: await oilBalance(q, b.id), autoDeduct: b.auto_deduct, withdrawRequested: !!open,
      thisMonth: Math.round(thisMonth), change: Math.round(thisMonth - lastMonth), gradeA: allL ? Math.round((aL / allL) * 100) : null,
      prices: Object.entries(OIL_PRICES).map(([g, p]) => ({ grade: g, price: p })),
      deposits: rows.map((r) => {
        const d = iso(r.date)
        return {
          id: String(r.id), date: d, liter: Number(r.liter), grade: r.grade, price: r.price_per_l, value: Math.round(Number(r.liter) * r.price_per_l), batch: r.batch,
          trail: [
            { t: 'Dijemput & disegel', d: `${d} · segel ${r.seal || '—'}`, done: true },
            { t: 'QC di hub', d: `${d} · grade ${r.grade}`, done: true },
            { t: 'Masuk batch', d: `${addDays(d, 2)} · ${r.batch}`, done: addDays(d, 2) <= today },
            { t: 'Dikirim ke mitra biodiesel', d: addDays(d, 8) <= today ? `Terkirim ${addDays(d, 8)}` : `Dijadwalkan ${addDays(d, 8)}`, done: addDays(d, 8) <= today },
          ],
        }
      }),
    })
  })

  portal.patch('/settings', async (req, res) => {
    const s = z.object({ autoDeduct: z.boolean().optional(), waReminder: z.boolean().optional() }).strict().parse(req.body)
    const db = await getDb()
    if (s.autoDeduct !== undefined) await db.query('UPDATE businesses SET auto_deduct = $2 WHERE id = $1', [req.biz.id, s.autoDeduct])
    if (s.waReminder !== undefined) await db.query('UPDATE businesses SET wa_reminder = $2 WHERE id = $1', [req.biz.id, s.waReminder])
    res.json({ ok: true })
  })

  portal.get('/invoices', async (req, res) => {
    const db = await getDb(); const q = db.query; const b = req.biz
    await ensureInvoices(q, b)
    const plan = planById(b.plan_id)
    const rows = await q('SELECT * FROM invoices WHERE business_id = $1 ORDER BY period DESC', [b.id])
    const [{ start }] = await q('SELECT min(date)::text AS start FROM surveys WHERE business_id = $1', [b.id])
    const endContract = addDays(iso(b.trial_ends || b.started_on), plan.contractMonths * 30)
    res.json({
      plan: { id: plan.id, name: plan.name, price: plan.price, perWeek: plan.perWeek, capacity: plan.capacity, contract: plan.contract, contractEnds: endContract },
      trial: b.trial && b.trial_ends && iso(b.trial_ends) >= todayWIB() ? { ends: iso(b.trial_ends) } : null,
      payMethod: b.pay_method, invoiceEmail: b.invoice_email, surveyDate: start,
      invoices: rows.map((r) => ({ id: r.id, number: r.number, period: r.period, periodLabel: monthLabel(r.period), plan: r.plan_label, amount: r.plan_amount, deduction: r.oil_deduction, slaCredit: r.sla_credit, total: r.total, status: r.status, due: iso(r.due_date), paidAt: r.paid_at })),
    })
  })

  portal.post('/invoices/:id/pay', async (req, res) => {
    uuid.parse(req.params.id)
    // Belum tersambung payment gateway: pembayaran disimulasikan dan ditandai jelas di UI.
    if (process.env.PAYMENTS_MODE === 'live') fail(501, 'Pembayaran langsung belum tersedia.')
    const db = await getDb()
    const [r] = await db.query(`UPDATE invoices SET status = 'paid', paid_at = now() WHERE id = $1 AND business_id = $2 AND status = 'unpaid' RETURNING id`, [req.params.id, req.biz.id])
    if (!r) fail(409, 'Invoice tidak ditemukan atau sudah lunas.')
    res.json({ ok: true, simulated: true })
  })

  portal.get('/outlets', async (req, res) => {
    const db = await getDb()
    const rows = await db.query('SELECT * FROM outlets WHERE business_id = $1', [req.biz.id])
    res.json({ outlets: rows.map((o) => ({ id: o.id, name: o.name, address: o.address, unload: o.unload_window, access: o.access, kgWeek: Number(o.est_kg_week), literWeek: Number(o.est_liter_week), bin: o.bin_code, binStatus: o.bin_status })) })
  })

  portal.get('/team', async (req, res) => {
    const db = await getDb()
    const rows = await db.query('SELECT id, email, role, created_at FROM team_invites WHERE business_id = $1 ORDER BY created_at', [req.biz.id])
    res.json({ owner: { name: req.user.name, email: req.user.email }, invites: rows })
  })

  portal.post('/team', async (req, res) => {
    const d = z.object({ email, role: z.enum(['Manajer outlet', 'Keuangan', 'Staf dapur']) }).parse(req.body)
    if (d.email === req.user.email.toLowerCase()) fail(400, 'Itu email akunmu sendiri.', { email: 'Gunakan email anggota tim.' })
    const db = await getDb()
    const [{ c }] = await db.query('SELECT count(*)::int AS c FROM team_invites WHERE business_id = $1', [req.biz.id])
    if (c >= 20) fail(400, 'Maksimal 20 anggota tim.')
    const rows = await db.query('INSERT INTO team_invites (business_id, email, role) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING id', [req.biz.id, d.email, d.role])
    if (!rows.length) fail(409, 'Email ini sudah diundang.', { email: 'Sudah diundang.' })
    res.status(201).json({ ok: true })
  })

  portal.delete('/team/:id', async (req, res) => {
    uuid.parse(req.params.id)
    const db = await getDb()
    await db.query('DELETE FROM team_invites WHERE id = $1 AND business_id = $2', [req.params.id, req.biz.id])
    res.json({ ok: true })
  })

  portal.get('/report.csv', async (req, res) => {
    const range = [7, 30, 90].includes(Number(req.query.range)) ? Number(req.query.range) : 30
    const db = await getDb()
    const from = addDays(todayWIB(), -(range - 1))
    const rows = await db.query(
      `SELECT to_char(ts AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD HH24:MI') AS waktu, category, kg FROM waste_logs
       WHERE business_id = $1 AND (ts AT TIME ZONE 'Asia/Jakarta')::date >= $2 ORDER BY ts`, [req.biz.id, from])
    const lines = ['waktu,kategori,kg', ...rows.map((r) => [r.waktu, r.category, Number(r.kg)].map(csvCell).join(','))]
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="lestari-food-waste-${range}hari.csv"`)
    res.send('﻿' + lines.join('\n'))
  })

  api.use('/portal', portal)
  api.use((_req, _res, next) => next(new HttpError(404, 'Endpoint tidak ditemukan.')))

  // Penanganan error terpusat: tidak pernah membocorkan stack trace ke klien.
  api.use((err, _req, res, _next) => {
    if (err instanceof z.ZodError) {
      const fields = {}
      for (const i of err.issues) fields[i.path.join('.') || '_'] ??= i.message
      return res.status(400).json({ error: Object.values(fields)[0] || 'Data tidak valid.', fields })
    }
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, ...(err.fields ? { fields: err.fields } : {}) })
    if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Data terlalu besar.' })
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Format data tidak valid.' })
    console.error('[api]', err)
    res.status(500).json({ error: 'Terjadi kesalahan di server. Coba lagi sebentar.' })
  })

  app.use('/api', api)
  return app
}

export { DEMO_EMAIL, now }
