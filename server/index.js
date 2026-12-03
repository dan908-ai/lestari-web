// Server Node untuk pengembangan lokal (API saja) dan produksi mandiri (API + hasil build React).
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import express from 'express'
import { createApp } from './app.js'
import { getDb } from './db.js'

const app = createApp()
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')

if (process.env.NODE_ENV === 'production' && fs.existsSync(dist)) {
  // Aset ber-hash boleh di-cache selamanya; index.html selalu divalidasi ulang.
  app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }))
  app.use(express.static(dist, { maxAge: '1d', index: false }))
  app.get(/^(?!\/api\/).*/, (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache')
    res.sendFile(path.join(dist, 'index.html'))
  })
}

const port = Number(process.env.PORT || 8787)
getDb().then((db) => {
  app.listen(port, () => console.log(`Lestari API siap di http://localhost:${port} (database: ${db.kind})`))
}).catch((e) => {
  console.error('Gagal menyiapkan database:', e)
  process.exit(1)
})
