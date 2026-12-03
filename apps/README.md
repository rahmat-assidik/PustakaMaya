# PustakaMaya

Aplikasi ini menggunakan Next.js dengan runtime Node.js sebagai backend dan PostgreSQL sebagai database.

## Persiapan

- Node.js 20.9 atau lebih baru
- PostgreSQL yang sedang berjalan

Install dependensi:

```bash
npm install
```

Buat database PostgreSQL bernama `pustakamaya`, lalu siapkan konfigurasi lokal:

```bash
cp .env.example .env.local
```

Ubah `DATABASE_URL` di `.env.local` sesuai kredensial dan alamat PostgreSQL Anda. Jangan commit file `.env.local`.

## Menjalankan aplikasi

```bash
npm run dev
```

Endpoint `GET /api/health` memeriksa koneksi database. Endpoint mengembalikan HTTP 200 jika database dapat diakses dan HTTP 503 jika koneksi atau konfigurasi database bermasalah.

## Antarmuka

Antarmuka menggunakan shadcn/ui, Tailwind CSS 4, dan font Geist. Halaman yang tersedia:

- `/` — dashboard dan ringkasan operasional
- `/circulation` — peminjaman, pengembalian, pinjaman, reservasi, serta denda
- `/members` dan `/catalog` — keanggotaan, bibliografi, dan eksemplar
- `/acquisitions` dan `/inventory` — pengadaan, penerimaan, serta stock opname
- `/reports` dan `/administration` — laporan, pengguna, kebijakan, izin, cabang, dan audit
- `/portal` — pratinjau portal anggota

Komponen shadcn/ui tambahan dapat dibuat dari direktori aplikasi dengan `npx shadcn add <nama-komponen>`.

### Autentikasi dan RBAC

Aplikasi memiliki fondasi RBAC server-side untuk peran administrator, kepala perpustakaan, petugas sirkulasi, kataloger, pengadaan, auditor, dan anggota. Semua halaman workspace memerlukan sesi; middleware juga menolak rute yang tidak sesuai izin dan mengarahkan ke `/403`.

Untuk development, salin `.env.example` ke `.env.local`. Akun demo menggunakan password `pustakamaya-demo` (ubah semua password sebelum deployment). Cookie sesi ditandatangani dengan HMAC SHA-256 menggunakan `AUTH_SESSION_SECRET`; production menolak berjalan tanpa secret tersebut. Sebelum produksi, ganti akun demo dengan penyedia autentikasi dan session store persisten, lalu tambahkan password hashing, CSRF protection, dan audit log.

Percobaan masuk dibatasi di `lib/rate-limit.ts`: 5 kegagalan per akun atau 20 kegagalan per IP dalam 15 menit akan menghasilkan `429` dengan header `Retry-After`. Batas per IP sengaja lebih longgar karena banyak pengguna sah dapat berbagi satu IP di belakang NAT. Hanya percobaan gagal yang dihitung, dan masuk yang berhasil mereset hitungan. Batas ini dapat diatur lewat `AUTH_LOGIN_MAX_ATTEMPTS` dan `AUTH_LOGIN_WINDOW_MS`. Penyimpanannya in-memory dan per proses, sehingga deployment multi-instance memerlukan penyimpanan bersama seperti Redis.

**Catatan:** halaman saat ini menggunakan data contoh. Beberapa formulir hanya mengubah pratinjau lokal dan belum menulis ke PostgreSQL. Jangan gunakan data pratinjau sebagai catatan operasional.
