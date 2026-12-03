# Lestari Web

Situs publik, pendaftaran langganan, dan Portal Mitra LESTARI: layanan pengelolaan food waste & minyak jelantah untuk dapur bisnis di Surabaya.

**Stack:** React 18 + Vite (frontend) · Node.js + Express 5 (API) · PostgreSQL (atau PGlite otomatis untuk lokal/demo)

## Menjalankan

```bash
npm install
npm run dev        # web di http://localhost:5173, API di :8787 (proxy /api otomatis)
npm test           # 11 uji API: CSRF, lockout, IDOR, rate limit, validasi, CSV
npm run build && INSECURE_LOCAL=1 npm start   # coba build produksi di http://localhost:8787
```

Akun demo: `demo@lestari.id` / `LestariDemo2026` (data 90 hari, dibuat ulang otomatis bila basi).

## Database

| Kondisi | Database |
|---|---|
| `DATABASE_URL` diisi | PostgreSQL sungguhan (Neon, Supabase, dll.) |
| Lokal tanpa `DATABASE_URL` | PGlite tersimpan di `./.data/pglite` |
| Vercel tanpa `DATABASE_URL` | PGlite di memori (data pendaftaran hilang saat instance dingin, cukup untuk demo) |

Skema dibuat otomatis saat API pertama kali jalan. **Untuk produksi, isi `DATABASE_URL`** (mis. Neon dari Vercel Marketplace).

## Keamanan yang diterapkan

- Kata sandi di-hash dengan **scrypt** + salt; perbandingan *timing-safe*; login untuk email tak terdaftar butuh waktu yang sama (tidak bisa menebak akun).
- **Sesi di server**: token acak 256-bit di cookie `HttpOnly` + `Secure` + `SameSite=Lax`; yang disimpan di DB hanya hash-nya. Logout mencabut sesi.
- **CSRF**: double-submit token (`X-CSRF-Token`) + cek header `Origin`. Token diganti setiap login.
- **Rate limit** per IP (login, pendaftaran, form kontak, API umum) + **kunci akun 15 menit** setelah 5 kali salah.
- **Validasi semua input di server** (zod), batas ukuran body 20 KB, query ber-parameter (tanpa SQL injection), setiap data portal dibatasi ke akun pemiliknya (anti-IDOR).
- **Header keamanan**: CSP ketat (tanpa skrip pihak ketiga), HSTS, `X-Frame-Options: DENY`, `nosniff`, Referrer & Permissions Policy.
- Ekspor CSV aman dari formula injection; honeypot anti-spam di form pilot; error server tidak pernah membocorkan stack trace.
- Font di-host sendiri (tanpa Google Fonts), kata sandi tidak pernah disimpan di browser.

## Performa

- Pemecahan kode per halaman (portal, checkout, harga dimuat saat dibutuhkan).
- Gambar hero di-preload dengan `srcset`, gambar lain *lazy*, aset ber-hash di-cache 1 tahun.
- Lighthouse (mobile, build produksi): Performance 96 · Accessibility 99–100 · Best Practices 100 · SEO 100.

## Struktur

```
api/index.js        entry Vercel Function (semua /api/*)
server/             Express app, keamanan, skema DB, seed demo, logika domain
shared/plans.js     paket & harga, dipakai frontend dan backend
src/                React (pages/, portal/, components/, lib/)
tests/              uji API (node:test + supertest)
```

## Catatan

- Pembayaran di portal masih **simulasi** (belum tersambung payment gateway); UI menyatakannya dengan jelas. Set `PAYMENTS_MODE=live` untuk menonaktifkan simulasi.
- Pengingat WhatsApp/email belum dikirim sungguhan; permintaan (jemput tambahan, pencairan, naik paket) tersimpan di tabel `service_requests` untuk ditindaklanjuti tim.
