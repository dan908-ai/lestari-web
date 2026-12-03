// Uji API end-to-end dengan database PGlite di memori: node --test tests/
import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'

process.env.PGLITE_DIR = 'memory://'
process.env.RATE_LIMIT_SCALE = '10'
const { createApp } = await import('../server/app.js')
const app = createApp()

const csrfOf = (res) => res.headers['set-cookie']?.find((c) => c.startsWith('lestari_csrf='))?.split(';')[0].split('=')[1]

async function session() {
  const agent = request.agent(app)
  const r = await agent.get('/api/health')
  let csrf = csrfOf(r)
  const post = async (url, body) => { const res = await agent.post(url).set('x-csrf-token', csrf).send(body); csrf = csrfOf(res) || csrf; return res }
  return { agent, post, csrf: () => csrf }
}

let demo
before(async () => {
  demo = await session()
  const r = await demo.post('/api/auth/login', { email: 'demo@lestari.id', password: 'LestariDemo2026' })
  assert.equal(r.status, 200)
})

test('menolak request tanpa token CSRF', async () => {
  const r = await request(app).post('/api/auth/login').send({ email: 'demo@lestari.id', password: 'x' })
  assert.equal(r.status, 403)
})

test('menolak origin asing', async () => {
  const s = await session()
  const r = await s.agent.post('/api/leads').set('x-csrf-token', s.csrf()).set('origin', 'https://evil.example').send({})
  assert.equal(r.status, 403)
})

test('login salah memberi pesan generik dan mengunci setelah 5 kali', async () => {
  const s = await session()
  const ord = await s.agent.get('/api/availability')
  const day = ord.body.days.find((d) => !d.closed).date
  const reg = await s.post('/api/orders', { planId: 'jemput', trial: true, usaha: 'Uji Kunci', pic: 'Penguji', wa: '81200000001', email: 'kunci@contoh.id', password: 'rahasia123', alamat: 'Jl. Uji No. 1, Surabaya', jam: '09.00', kg: 0, liter: 0, akses: 'Motor', surveyDate: day, surveyTime: '15.00', pickupDays: ['Sel'], pay: 'qris', agree: true })
  assert.equal(reg.status, 201)
  const s2 = await session()
  const bad = await s2.post('/api/auth/login', { email: 'tidakada@contoh.id', password: 'salah1234' })
  assert.equal(bad.status, 401)
  assert.equal(bad.body.error, 'Email atau kata sandi salah.')
  let last
  for (let i = 0; i < 5; i++) last = await s2.post('/api/auth/login', { email: 'kunci@contoh.id', password: 'salah1234' })
  assert.match(last.body.error, /dikunci/)
  const locked = await s2.post('/api/auth/login', { email: 'kunci@contoh.id', password: 'rahasia123' })
  assert.equal(locked.status, 423)
})

test('portal butuh login', async () => {
  const r = await request(app).get('/api/portal/overview')
  assert.equal(r.status, 401)
})

test('overview, waste, oil, invoices untuk akun demo', async () => {
  const o = await demo.agent.get('/api/portal/overview')
  assert.equal(o.status, 200)
  assert.ok(o.body.kpi.wasteKg > 0)
  const w = await demo.agent.get('/api/portal/waste?range=30')
  assert.equal(w.body.daily.length, 30)
  assert.ok(w.body.insights.length > 0)
  const oil = await demo.agent.get('/api/portal/oil')
  assert.ok(oil.body.deposits.length > 0)
  const inv = await demo.agent.get('/api/portal/invoices')
  assert.ok(inv.body.invoices.every((x) => x.total === x.amount - x.deduction))
})

test('skip & batal skip menghormati batas H-1 12.00 WIB', async () => {
  const p = await demo.agent.get('/api/portal/pickups')
  const ok = p.body.items.find((x) => x.canChange && x.status === 'scheduled')
  assert.equal((await demo.post(`/api/portal/pickups/${ok.id}/skip`, { reason: 'Volume sedikit' })).status, 200)
  assert.equal((await demo.post(`/api/portal/pickups/${ok.id}/unskip`, {})).status, 200)
  const late = p.body.items.find((x) => !x.canChange && x.status === 'scheduled')
  if (late) assert.equal((await demo.post(`/api/portal/pickups/${late.id}/skip`, {})).status, 409)
  assert.equal((await demo.post('/api/portal/pickups/bukan-uuid/skip', {})).status, 400)
})

test('tidak bisa mengubah data bisnis lain (IDOR)', async () => {
  const s = await session()
  const day = (await s.agent.get('/api/availability')).body.days.find((d) => !d.closed).date
  await s.post('/api/orders', { planId: 'hemat', trial: true, usaha: 'Resto Lain', pic: 'Pemilik Lain', wa: '81200000002', email: 'lain@contoh.id', password: 'rahasia123', alamat: 'Jl. Lain No. 2, Surabaya', jam: '09.00', kg: 0, liter: 0, akses: 'Motor', surveyDate: day, surveyTime: '14.00', pickupDays: ['Sel', 'Jum'], pay: 'qris', agree: true })
  const theirs = (await s.agent.get('/api/portal/pickups')).body.items.find((x) => x.canChange)
  const r = await demo.post(`/api/portal/pickups/${theirs.id}/skip`, {})
  assert.equal(r.status, 404)
})

test('pendaftaran memvalidasi input & slot survei', async () => {
  const s = await session()
  const day = (await s.agent.get('/api/availability')).body.days.find((d) => !d.closed).date
  const base = { planId: 'hemat', trial: true, usaha: 'Warung Uji', pic: 'Uji', wa: '0812-3456-0000', email: 'uji@contoh.id', password: 'rahasia123', alamat: 'Jl. Uji No. 3, Surabaya', jam: '09.00', kg: 10, liter: 2, akses: 'Pick-up', surveyDate: day, surveyTime: '08.00', pickupDays: ['Sel', 'Jum'], pay: 'va', agree: true }
  assert.equal((await s.post('/api/orders', { ...base, password: 'pendek' })).status, 400)
  assert.equal((await s.post('/api/orders', { ...base, pickupDays: ['Sel'] })).status, 400)
  assert.equal((await s.post('/api/orders', { ...base, surveyDate: '2020-01-01' })).status, 400)
  const ok = await s.post('/api/orders', base)
  assert.equal(ok.status, 201)
  assert.equal(ok.body.trial, true)
  const dup = await (await session()).post('/api/orders', { ...base, surveyTime: '09.00' })
  assert.equal(dup.status, 409)
})

test('rate limit pendaftaran aktif', async () => {
  const s = await session()
  let last
  for (let i = 0; i < 70; i++) last = await s.post('/api/orders', {})
  assert.equal(last.status, 429)
})

test('ekspor CSV aman dari formula injection', async () => {
  const r = await demo.agent.get('/api/portal/report.csv?range=7')
  assert.equal(r.status, 200)
  assert.match(r.headers['content-type'], /text\/csv/)
  assert.ok(!/\n[=+\-@]/.test(r.text))
})

test('logout mencabut sesi di server', async () => {
  const s = await session()
  await s.post('/api/auth/login', { email: 'demo@lestari.id', password: 'LestariDemo2026' })
  assert.equal((await s.agent.get('/api/portal/overview')).status, 200)
  await s.post('/api/auth/logout', {})
  assert.equal((await s.agent.get('/api/portal/overview')).status, 401)
})
