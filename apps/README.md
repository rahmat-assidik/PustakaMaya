# PustakaMaya

Aplikasi ini menggunakan Next.js dengan runtime Node.js sebagai backend dan PostgreSQL sebagai database.

## Persiapan

- Node.js 20.9 atau lebih baru
- Docker Engine dengan Docker Compose plugin

Install dependensi:

```bash
npm install
```

Siapkan konfigurasi lokal dan isi password khusus untuk container PostgreSQL. File `.env` tidak boleh di-commit:

```bash
cp .env.example .env
```

Ubah `POSTGRES_PASSWORD` menjadi password acak yang kuat. `DATABASE_URL` harus memakai kredensial sama dengan `POSTGRES_USER` dan `POSTGRES_PASSWORD`. Container dipublikasikan hanya di localhost port `5433` secara default agar tidak bentrok dengan PostgreSQL lokal yang biasanya memakai `5432`; nilai port ini dapat diubah lewat `POSTGRES_PORT`, dan port pada `DATABASE_URL` harus disesuaikan.

Jalankan PostgreSQL secara lokal dalam container:

```bash
docker compose up -d db
docker compose ps
```

Skema PostgreSQL ternormalisasi dikelola melalui migrasi SQL di `db/migrations/`. Setelah container sehat, jalankan dari direktori `apps`:

```bash
npm run db:migrate
```

Migrasi menerapkan berkas SQL yang belum tercatat secara atomik dan berurutan; tabel `schema_migrations` menjadi catatan migrasi terpusat. Migrasi aman dijalankan ulang. Data database disimpan pada named volume Docker `pustakamaya-postgres`; `docker compose down` tidak menghapusnya. Untuk menghapus data secara permanen, jalankan `docker compose down -v`.

## Menjalankan aplikasi

```bash
npm run dev
```

Endpoint `GET /api/health` memeriksa koneksi database. Endpoint mengembalikan HTTP 200 jika database dapat diakses dan HTTP 503 jika koneksi atau konfigurasi database bermasalah.

### API katalog dan anggota

`GET /api/catalog` dan `GET /api/members` tetap memerlukan izin baca. Buat anggota dengan `POST /api/members` (izin `members.manage`); ubah/hapus melalui `PUT` atau `DELETE /api/members/:id`. Bibliografi dibuat dengan `POST /api/catalog` dan diubah/dihapus melalui `PUT` atau `DELETE /api/catalog/:id` (izin `catalog.write`). Body tulis memakai JSON dan nama kolom skema database dalam snake_case; katalog mendukung `author_ids` dan `subject_ids` opsional untuk mengatur relasi secara atomik. Penghapusan ditolak dengan HTTP 409 jika anggota memiliki pinjaman/reservasi atau bibliografi memiliki eksemplar/referensi.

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

Untuk development, salin `.env.example` ke `.env.local` dan siapkan PostgreSQL melalui `DATABASE_URL`. Jalankan `npm run db:migrate`, lalu `npm run db:seed-admin` untuk membuat administrator interaktif; password diketik tanpa echo dan disimpan hanya sebagai scrypt salted hash. Cookie sesi tetap ditandatangani dengan HMAC SHA-256 menggunakan `AUTH_SESSION_SECRET`; production menolak berjalan tanpa secret tersebut.

Percobaan masuk dibatasi di `lib/rate-limit.ts`: 5 kegagalan per akun atau 20 kegagalan per IP dalam 15 menit akan menghasilkan `429` dengan header `Retry-After`. Batas per IP sengaja lebih longgar karena banyak pengguna sah dapat berbagi satu IP di belakang NAT. Hanya percobaan gagal yang dihitung, dan masuk yang berhasil mereset hitungan. Batas ini dapat diatur lewat `AUTH_LOGIN_MAX_ATTEMPTS` dan `AUTH_LOGIN_WINDOW_MS`. Penyimpanannya in-memory dan per proses, sehingga deployment multi-instance memerlukan penyimpanan bersama seperti Redis.

**Catatan:** halaman saat ini menggunakan data contoh. Beberapa formulir hanya mengubah pratinjau lokal dan belum menulis ke PostgreSQL. Jangan gunakan data pratinjau sebagai catatan operasional.
