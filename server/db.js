// Lapisan database: PostgreSQL sungguhan bila DATABASE_URL diisi (mis. Neon/Supabase),
// selain itu PGlite (Postgres yang berjalan di dalam proses Node) supaya proyek langsung jalan
// tanpa instalasi apa pun. SQL-nya sama persis untuk keduanya.
import { SCHEMA } from './schema.js'
import { seedDemo } from './seed.js'

let ready = null

async function createPg(url) {
  const { default: pg } = await import('pg')
  pg.types.setTypeParser(1082, (v) => v) // DATE tetap 'YYYY-MM-DD' (tanpa geser zona waktu)
  const pool = new pg.Pool({
    connectionString: url,
    max: Number(process.env.PG_POOL_MAX || 5),
    ssl: /sslmode=disable|localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: true },
  })
  return {
    kind: 'postgres',
    query: async (sql, params = []) => (await pool.query(sql, params)).rows,
    exec: async (sql) => { await pool.query(sql) },
    tx: async (fn) => {
      const client = await pool.connect()
      try {
        await client.query('BEGIN')
        const out = await fn({ query: async (s, p = []) => (await client.query(s, p)).rows })
        await client.query('COMMIT')
        return out
      } catch (e) {
        await client.query('ROLLBACK')
        throw e
      } finally {
        client.release()
      }
    },
    lock: async (fn) => {
      const client = await pool.connect()
      try {
        await client.query('SELECT pg_advisory_lock(424242)')
        return await fn()
      } finally {
        await client.query('SELECT pg_advisory_unlock(424242)').catch(() => {})
        client.release()
      }
    },
  }
}

async function createPglite() {
  const { PGlite } = await import('@electric-sql/pglite')
  // Di Vercel tanpa DATABASE_URL: data di memori (reset saat instance dingin) — cukup untuk demo.
  const dir = process.env.PGLITE_DIR || (process.env.VERCEL ? undefined : './.data/pglite')
  const opts = { parsers: { 1082: (v) => v } }
  const db = dir ? new PGlite(dir, opts) : new PGlite(opts)
  await db.waitReady
  return {
    kind: dir && !dir.startsWith('memory') ? 'pglite-file' : 'pglite-memory',
    query: async (sql, params = []) => (await db.query(sql, params)).rows,
    exec: async (sql) => { await db.exec(sql) },
    tx: (fn) => db.transaction(async (t) => fn({ query: async (s, p = []) => (await t.query(s, p)).rows })),
    lock: (fn) => fn(),
  }
}

async function init() {
  const url = process.env.DATABASE_URL
  const db = url ? await createPg(url) : await createPglite()
  await db.lock(async () => {
    await db.exec(SCHEMA)
    await seedDemo(db)
  })
  return db
}

export function getDb() {
  if (!ready) ready = init().catch((e) => { ready = null; throw e })
  return ready
}
