# Sistem Monitoring dan Rekomendasi Perkembangan Siswa Berbasis Website

**SD Negeri 4 Keling, Kabupaten Jepara**

Sistem informasi berbasis web untuk memantau perkembangan siswa SD pada tiga dimensi — **akademik, kehadiran, dan catatan kejadian sikap** — secara terintegrasi untuk Wali Kelas, Kepala Sekolah, Orang Tua, dan Admin. Sistem menggunakan **Sistem Pendukung Keputusan (SPK)** dengan metode **Simple Additive Weighting (SAW)** untuk mengklasifikasikan kondisi siswa, dilengkapi **rule-based recommendation** serta **notifikasi ganda** (real-time in-app via Socket.io + WhatsApp via Fonnte).

---

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [Arsitektur Sistem](#arsitektur-sistem)
- [Stack Teknologi](#stack-teknologi)
- [Struktur Folder](#struktur-folder)
- [Role Pengguna](#role-pengguna)
- [Persiapan Lingkungan](#persiapan-lingkungan)
- [Instalasi (Development)](#instalasi-development)
- [Seed Data Demo](#seed-data-demo)
- [Catatan Sikap & Migrasi v1.1](#catatan-sikap--migrasi-v11)
- [Deploy & Produksi](#deploy--produksi)
- [Backup & Restore Database](#backup--restore-database)
- [Testing](#testing)
- [Logika SPK](#logika-spk)

---

## Fitur Utama

| Modul | Deskripsi |
|---|---|
| **Landing page publik** | Info sekolah + daftar berita/artikel, halaman detail artikel. Bisa dibuka tanpa login. |
| **Login terpusat** | Satu halaman login untuk semua role; redirect otomatis ke dashboard masing-masing. |
| **Wali Kelas** | Unggah nilai (judul bebas + file pendukung), input kehadiran (Hadir/Izin/Sakit/Alpa), buat **catatan kejadian sikap** (kategori + keterangan, tanpa skala 1-5), tandai siswa **ABK**, lihat klasifikasi SPK & rekomendasi per siswa, kirim notifikasi. |
| **Kepala Sekolah** | Dashboard rekap seluruh kelas, statistik distribusi kondisi, filter kategori/kelas/**tahun ajaran**, generate laporan, **ekspor PDF resmi** (kop surat + tanda tangan). |
| **Orang Tua** | Login khusus (username = tahun angkatan + no absen), wajib ganti password pertama kali, lihat skor & grafik perkembangan anak, rekomendasi pendampingan di rumah, terima notifikasi ganda. |
| **Admin** | CRUD data master (siswa, kelas, tahun ajaran, mapel) + validasi unik (NISN), CRUD akun + reset password + aktif/nonaktif, konfigurasi bobot SPK (validasi total = 100%), kelola artikel, akses **general** sebagai Wali Kelas / Kepala Sekolah. |
| **SPK SAW** | Skoring & klasifikasi otomatis (Baik/Aman, Perlu Perhatian, Berisiko, **Data Belum Lengkap**); siswa **ABK dikecualikan** dari skoring otomatis. Bobot & ambang batas bisa dikonfigurasi. |
| **Rule-based recommendation** | Rekomendasi tindak lanjut beda tiap kondisi (akademik→les, kehadiran→investigasi, sikap→coaching, gabungan→gabungan, data belum lengkap→lengkapi data, ABK→pendekatan khusus) + sorot mapel terlemah. |
| **Notifikasi ganda** | Saat nilai baru diinput atau catatan sikap dibuat: real-time in-app (badge/lonceng via Socket.io) + WhatsApp via Fonnte. |

---

## Arsitektur Sistem

```
┌─────────────────────────┐        ┌─────────────────────────┐
│  Client (Vue 3 + Vite)  │  HTTP  │  Server (Node.js/Express)│
│  - Pinia state          │◄──────►│  - REST API (RESTful)    │
│  - Vue Router           │  WS    │  - Socket.io (real-time) │
│  - Socket.io-client     │◄──────►│  - Sequelize ORM         │
└─────────────────────────┘        │  - Zod validation        │
                                   │  - Helmet + httpOnly cookie│
                                   └────────────┬────────────┘
                                                │
                                         ┌──────▼──────┐
                                         │  Database   │
                                         │  MySQL      │
                                         └─────────────┘
                        Notifikasi WhatsApp (Fonnte API)
```

- **Backend**: Node.js + Express, autentikasi JWT pada **httpOnly cookie**, otorisasi berbasis role (RBAC), validasi Zod, keamanan Helmet.
- **Frontend**: Vue 3 + Vite + Pinia + Vue Router, Tailwind CSS.
- **Real-time**: Socket.io (notifikasi in-app, badge lonceng).
- **Database**: MySQL untuk produksi dan SQLite untuk development offline, keduanya via Sequelize ORM; skema dikelola `sequelize-cli` (migrasi). Migration terbaru memiliki cabang untuk kedua dialect.
- **Perancangan**: metode **Prototyping**; perancangan UML (Use Case, Activity, Sequence, Class) disesuaikan dengan kebutuhan skripsi.

---

## Stack Teknologi

| Layer | Teknologi |
|---|---|
| Frontend | Vue 3, Vite, Pinia, Vue Router, Tailwind CSS, Axios, Socket.io-client, jsPDF |
| Backend | Node.js, Express, Socket.io, jsonwebtoken, bcryptjs, Helmet, Zod, Multer |
| Database | MySQL (XAMPP), Sequelize ORM, sequelize-cli |
| Notifikasi | Fonnte (WhatsApp gateway), Socket.io |
| Testing | Node built-in test runner (`node --test`), Vitest + Vue Test Utils |
| Linting | ESLint (flat config) server & client |

---

## Struktur Folder

```
monitoring-sd-n-4-keling/
├── client/                        # Frontend Vue 3
│   └── src/
│       ├── components/            # Komponen reusable
│       ├── layouts/               # Layout aplikasi (sidebar, dll)
│       ├── router/                # Konfigurasi rute + guard role
│       ├── services/              # Axios instance (api)
│       ├── stores/                # Pinia (auth, notifikasi, toast, dll)
│       ├── utils/                 # Format, export CSV
│       └── views/                 # Halaman per role
│           ├── public/            # Landing & artikel
│           ├── auth/              # Login, ganti password
│           ├── admin/             # Dashboard & data master
│           ├── guru/              # Wali Kelas
│           ├── kepsek/            # Kepala Sekolah
│           └── orangtua/          # Orang Tua
│
└── server/                        # Backend Express
    ├── src/
    │   ├── config/                # env & koneksi database
    │   ├── controllers/           # Logika endpoint
    │   ├── database/              # config.cjs & migrasi sequelize-cli
    │   ├── middlewares/           # auth (JWT+RBAC), upload, rateLimit
    │   ├── models/                # Definisi model Sequelize
    │   ├── routes/                # Definisi rute REST
    │   ├── services/              # SPK, rapor, notifikasi, fonnte
    │   ├── validators/            # Skema Zod
    │   ├── index.js               # Entry point server
    │   └── seed.js                # Seed data demo
    ├── scripts/                   # Backup & restore database
    ├── .env.example               # Contoh konfigurasi dev
    └── .env.production.example    # Contoh konfigurasi produksi
```

---

## Role Pengguna

| Role | Redirect | Akses |
|---|---|---|
| `admin` | `/admin` | Data master, akun, konfigurasi SPK, artikel, akses general sebagai guru/kepsek |
| `wali_kelas` | `/guru` | Nilai, kehadiran, catatan sikap, status ABK, dashboard klasifikasi kelas, rekomendasi |
| `kepala_sekolah` | `/kepsek` | Rekap seluruh kelas, laporan, ekspor PDF, rapor |
| `orang_tua` | `/orangtua` | Skor & rekomendasi anak, notifikasi |

**Login orang tua**: username = tahun angkatan + nomor absen (3 digit), contoh `2025001`. Password awal dibuat acak oleh admin dan hanya ditampilkan sekali; pengguna wajib mengganti password saat login pertama kali (`mustChangePassword = true`).

---

## Persiapan Lingkungan

1. **Node.js** versi 18+ (disarankan 20 LTS).
2. **MySQL** — di sini memakai **XAMPP** (MariaDB). Pastikan service MySQL berjalan pada port `3306`, user `root` tanpa password (default lokal).
3. Buat database kosong di MySQL:
   ```sql
   CREATE DATABASE monitoring_siswa CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
   (Opsional sesuaikan kredensial di `.env`.)

> Untuk development *offline* tanpa MySQL, Anda bisa memakai **SQLite** (lihat `.env.example`). Untuk produksi tetap disarankan MySQL.

---

## Instalasi (Development)

```bash
# 1. Install semua dependensi (root + server + client)
npm install
npm install --prefix server
npm install --prefix client

# 2. Siapkan konfigurasi server
cd server
cp .env.example .env
#   -> sesuaikan DB_DIALECT=mysql, DB_NAME, dll. sesuai lingkungan
cd ..

# 3. Jalankan migrasi untuk membuat skema tabel di database
npm run db:migrate --prefix server

# 4. (Opsional) isi data demo
npm run db:seed --prefix server

# 5. Jalankan server + client bersamaan
npm run dev
```

Akses:
- Frontend: http://localhost:5175
- API: http://localhost:5000/api
- Health check: http://localhost:5000/api/health

---

## Seed Data Demo

Mengisi data contoh: admin, kepala sekolah, 6 wali kelas, siswa + akun orang tua, nilai/kehadiran/catatan sikap, konfigurasi SPK, dan artikel.

```bash
npm run db:seed --prefix server
```

**Akun demo** (hanya muncul di frontend bila `VITE_DEMO_MODE=true`):

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `Admin#2026` |
| Kepala Sekolah | `kepsek` | `Kepsek#2026` |
| Wali Kelas 1-6 | `wali1` … `wali6` | `Wali#2026` |
| Orang Tua | lihat di bawah | `Ortu#2026` |

Password demo dapat diganti lewat variabel `DEMO_ADMIN_PASSWORD`, `DEMO_KEPSEK_PASSWORD`, `DEMO_WALI_PASSWORD`, dan `DEMO_ORANGTUA_PASSWORD` sebelum seed. Seed **menolak berjalan** saat `NODE_ENV=production` kecuali `SEED_ALLOW_PRODUCTION=true` diisi secara eksplisit.

**Login orang tua demo**: username = `2025` + nomor absen (3 digit), contoh `2025001`, `2025002`, dst.

> Seed **idempoten** — jika data demo sudah ada, seed akan dilewati. Untuk mereset data demo (tanpa menghapus skema/migrasi): `SEED_FORCE=true npm run db:seed --prefix server`.
>
> Bila database sudah berisi data demo lama dan hanya password akun yang perlu diselaraskan dengan tabel di atas, jalankan `npm run db:demo-passwords --prefix server`. Skrip ini menolak berjalan di produksi dan hanya menyentuh akun demo yang dikenal.

> **Untuk demo lokal/offline**, buat `client/.env` berisi `VITE_DEMO_MODE=true` agar kredensial demo tampil di halaman login. Jangan aktifkan di produksi.

---

## Catatan Sikap & Migrasi v1.1

Revisi v1.1 mengganti **Penilaian Sikap skala 1-5** dengan **Catatan Kejadian**. Tidak ada sistem baru yang dibangun: tabel `sikap` tetap dipakai, hanya kolom dan kontraknya yang disesuaikan.

**Model penilaian**

- Setiap catatan menyimpan `kategori`, `jenis` (aspek sosial/spiritual), `keterangan`, `tanggal`, `pengurangan`, `guruId`, dan opsional `kehadiranId`.
- `nilaiSikap = max(0, 100 - totalPengurangan)`; `R_S = nilaiSikap / 100`.
- Bolos wajib memiliki baris presensi `alpa` yang cocok (siswa + tanggal + periode sama). `tahunAjaranId` diambil dari baris `Kehadiran` tersebut, pengurangan sikapnya `0`, dan dampaknya hanya pada kriteria Kehadiran. Jika tidak ada presensi yang cocok, catatan ditolak tanpa membuat/mengubah presensi.
- Tanggal kejadian harus berada di dalam rentang semester/periode aktif.
- Tanpa catatan ≠ predikat tertentu. Skor 100 (`R_S = 1`) adalah konsekuensi model insidental; jumlah catatan hanya ditampilkan sebagai informasi, bukan bobot SAW tambahan.

**Kategori dan angka pengurangan (konfigurasi teknis sementara)**

| Kategori | Pengurangan |
|---|---|
| Bolos | 0 |
| Tidak mengerjakan tugas | 5 |
| Berkelahi dengan teman | 10 |
| Memalak uang teman | 20 |
| Membully teman/perundungan | 20 |
| Berbicara kotor kepada teman | 5 |
| Tidak sopan kepada guru | 10 |
| Lainnya (aspek + keterangan wajib) | 5 |

> Angka-angka di atas **bukan keputusan resmi kepala sekolah**. Nilai resmi dapat dimasukkan kemudian dengan mengubah hanya `server/src/config/sikap.js`; riwayat catatan lama tetap memakai `pengurangan` yang tersimpan pada barisnya masing-masing.

**Perubahan struktur tabel `sikap`**

| Sebelum | Sesudah |
|---|---|
| `id`, `jenis`, **`nilai` (INTEGER 1-5)**, `catatan`, `tanggal`, `siswaId`, `tahunAjaranId`, `createdAt`, `updatedAt` | `id`, `jenis`, **`kategori`**, **`pengurangan`**, `catatan`, `tanggal`, `siswaId`, `tahunAjaranId`, **`guruId`**, **`kehadiranId`**, `createdAt`, `updatedAt` |
| Index `sikap_siswa_ta_idx` | Index `sikap_siswa_ta_idx` + index unik `sikap_kehadiran_unik` pada `kehadiranId` |

Tabel lain tidak diubah. Migration `20261128000000-catatan-kejadian-sikap.cjs` memiliki cabang SQLite (membangun ulang tabel `sikap` karena keterbatasan `ALTER TABLE ... ADD CONSTRAINT`) dan MySQL (penambahan kolom/FK/index secara inkremental). Cabang `down` hanya mengembalikan struktur lama; **baris demo yang dihapus tidak dapat dipulihkan tanpa backup**.

**Menjalankan migrasi**

```bash
# WAJIB: backup dulu. MySQL:
npm run db:backup --prefix server
# SQLite: salin server/database/dev.sqlite ke lokasi aman

npm run db:migrate --prefix server
```

> Migration revisi v1.1 **sudah dijalankan** setelah backup dibuat: `server/backups/monitoring_siswa_20261128_144338.sql` (SHA-256 `c806f8ac37663a460ba3f78aaffffee06ef73a10210761a3c56d15f31dde4c71`). Seed dijalankan tanpa `SEED_FORCE=true` dan **dilewati** karena data demo sudah ada, sehingga baris sikap demo yang dibersihkan migrasi belum terisi ulang. Test server 77/77 lulus, test client 11/11 lulus, lint server/client bersih, dan build client berhasil—status ini diverifikasi pada 28 November 2026. Revisi lanjutan minimal 30 November menambah validasi Bolos/aspek dan test terkait, tetapi test, lint, dan build **belum dijalankan ulang** untuk revisi lanjutan tersebut. UAT/Black Box **belum dijalankan**. Jangan menjalankan `SEED_FORCE=true` tanpa izin eksplisit.

**Kontrak API yang berubah**

- `POST /api/guru/sikap` → `{ daftar: [{ siswaId, kategori, jenis?, catatan?, tanggal? }] }`. Tujuh kategori baku otomatis menggunakan aspek Sosial; request dengan aspek Spiritual untuk kategori tersebut ditolak. Kategori `Lainnya` wajib memilih aspek Sosial atau Spiritual dan mengisi keterangan.
- `GET /api/guru/sikap/:siswaId` → `list` berisi `{ id, tanggal, kategori, aspek, keterangan }`
- `GET /api/ortu/sikap` → `ringkas: { nilai, jumlahCatatan, tanpaCatatan }` dan `list` berisi catatan (tanpa `guruId`)
- `GET /api/ortu/monitoring` → `sikap` dikelompokkan per tanggal: `{ tanggal, daftar: [...] }`
- `GET /api/ortu/rapor` → `ringkasSikap` berupa objek dan `daftarSikap`

---

## Deploy & Produksi

Konfigurasi produksi disediakan di `server/.env.production.example` (salin sebagai `.env` di server deployment). Poin penting:

1. **`NODE_ENV=production`** → memaksa validasi `JWT_SECRET` (minimal 32 karakter acak). Server menolak berjalan tanpa ini.
2. **`DB_SYNC=none`** → menonaktifkan auto-sync supaya skema dikelola eksklusif lewat migrasi. Jangan pakai auto-sync di produksi.
3. **Jalankan migrasi sekali** di server produksi: `npm run db:migrate --prefix server`.
4. **`APP_DOMAIN` / `CORS_ORIGIN`** → set ke domain frontend Anda (dipakai untuk CORS & link notifikasi). Bisa lebih dari satu origin, dipisah koma.
5. **`DEMO_MODE=false`** dan **`VITE_DEMO_MODE` tidak diisi** → kredensial demo tidak pernah tampil di produksi.
6. **Build frontend** dan sajikan sebagai file statik:
   ```bash
   npm run build --prefix client
   ```
   Hasil build di `client/dist`. Anda bisa menyajikannya lewat server statik (nginx / Apache) atau `Vite preview`. Atur `VITE_SITE_URL` sebelum build agar canonical/OG/sitemap memakai domain yang benar.
7. **Cookie secure**: pada produksi, cookie token otomatis diberi atribut `Secure` (HTTPS) dan memakai prefix `__Host-`.
8. **Reverse proxy**: set `TRUST_PROXY=1` bila di belakang nginx/Caddy agar rate limit memakai IP klien yang benar.
9. **Rotasi rahasia**: `JWT_SECRET` dan `FONNTE_TOKEN` yang pernah masuk riwayat git publik harus dianggap bocor. Ganti keduanya sebelum produksi.
10. **Instalasi produksi**: gunakan `npm ci --omit=dev --prefix server` agar dependensi dev/build (termasuk `sqlite3`) tidak terpasang. Produksi memakai MySQL.
11. **Hak akses database**: gunakan user MySQL khusus aplikasi dengan hak minimum; jalankan migrasi memakai user yang berhak DDL, lalu kembalikan ke hak operasional.

Langkah umum deploy (misal VPS + nginx):

```bash
# server side
NODE_ENV=production npm start --prefix server

# frontend (built) disajikan oleh web server, proxy /api ke server:5000
```

---

## Backup & Restore Database

Skrip disediakan di `server/scripts/` (membaca kredensial dari `.env`).

```bash
# Backup (mysqldump) ke folder BACKUP_DIR (default server/backups/)
# - password dikirim lewat MYSQL_PWD, bukan argumen CLI
# - checksum SHA-256 dibuat otomatis
# - backup > 14 hari dihapus otomatis
npm run db:backup --prefix server

# Restore dari dump terbaru (AKAN MENIMPA database)
npm run db:restore --prefix server
# atau tentukan file
pwsh server/scripts/restore.ps1 -File server/backups/monitoring_siswa_20260201_100000.sql
```

> Pastikan `mysqldump`/`mysql` berada di PATH. Jika memakai XAMPP, skrip otomatis mencoba `C:\xampp\mysql\bin\`.
>
> File backup berisi data pribadi siswa. Folder `backups/` sudah masuk `.gitignore`; simpan salinan di lokasi terenkripsi dan jangan pernah commit ke git. Detail prosedur ada di [`docs/backup-restore.md`](docs/backup-restore.md).

---

## Keamanan

Ringkasan pengendalian keamanan yang sudah diterapkan:

- **Autentikasi**: JWT HS256 di cookie `httpOnly` (prefix `__Host-` saat HTTPS), issuer/audience diverifikasi, dan token otomatis tidak berlaku setelah password diganti (sidik jari `pv`).
- **Otorisasi**: RBAC per role + validasi akses kelas/siswa di server (bukan hanya di UI).
- **CSRF**: double-submit cookie dengan token bertanda tangan HMAC dan perbandingan timing-safe.
- **Rate limit**: per IP, per IP+username, dan per akun untuk login; rate limit terpisah untuk API dan unggahan.
- **Password**: minimal 8 karakter, wajib huruf+angka, tidak boleh memuat username/nama/tanggal lahir, dan password sementara dibuat secara kriptografis.
- **Wajib ganti password**: akun baru/reset password memakai `mustChangePassword` yang ditegakkan di server.
- **Upload**: nama file acak, validasi MIME + magic bytes, batas ukuran, dan penyajian statis dengan `nosniff`.
- **Audit**: aksi sensitif (login, perubahan akun, reset password, CRUD data, artikel) dicatat ke tabel `audit_logs` secara best-effort.
- **Hardening HTTP**: Helmet, CSP, CORS allowlist, body limit, `frame-ancestors 'none'`, timeout server, graceful shutdown, dan error tanpa membocorkan detail internal.
- **Privasi data**: dump SQL berisi PII tidak lagi dilacak git; kredensial demo hanya aktif lewat `DEMO_MODE`/`VITE_DEMO_MODE`.
- **Dependensi**: `npm audit --omit=dev` bersih (0 kerentanan produksi) untuk server maupun client; `sqlite3` hanya dipakai di lingkungan dev.

Catatan lengkap dan checklist demo: [`docs/security-notes.md`](docs/security-notes.md) dan [`docs/demo-checklist.md`](docs/demo-checklist.md).

> Tidak ada sistem yang 100% aman. Untuk produksi, wajib HTTPS, rotasi `JWT_SECRET`/`FONNTE_TOKEN`, backup terenkripsi, pembatasan akses database, dan pemantauan log.

---

## Testing

```bash
# Test server (Node built-in test runner)
npm test --prefix server

# Test client (Vitest)
npm test --prefix client

# Lint
npm run lint --prefix server
npm run lint --prefix client

# Build client
npm run build --prefix client
```

---

## Logika SPK

**Simple Additive Weighting (SAW)** — semua kriteria bersifat *benefit* (semakin tinggi semakin baik).

| Kriteria | Bobot mentah | Bobot ternormalisasi (presisi) | Tampilan |
|---|---|---|---|
| C1 Akademik | 4 | 4/13 | 0,31 / 31% |
| C2 Kehadiran | 4 | 4/13 | 0,31 / 31% |
| C3 Sikap | 5 | 5/13 | 0,38 / 38% |
| **Total** | **13** | **1** | **100%** |

Backend menyimpan dan memakai rasio presisi `4/13`, `4/13`, `5/13`; pembulatan dua desimal hanya untuk tampilan.

Secara default, seluruh perhitungan dan laporan memakai **semester aktif** yang diatur Admin di halaman Tahun Ajaran. Untuk tahun ajaran 2025/2026: Ganjil `2025-07-14` s/d `2025-12-21`, Genap `2026-01-05` s/d `2026-06-21`. Laporan dengan rentang tanggal eksplisit memakai rentang tersebut.

Normalisasi benefit (semakin tinggi semakin baik):

- Akademik: `R_A = rata-rata dari rata-rata tiap mata pelajaran / 100` (setiap mapel bobotnya sama, tanpa memedulikan jumlah catatan)
- Kehadiran: `R_K = (hadir + izin + sakit) / tanggal kehadiran yang tercatat` → hanya **alpa** yang menurunkan skor; izin dan sakit tetap dihitung hadir efektif
- Sikap: `nilaiSikap = max(0, 100 - totalPengurangan)` dari seluruh catatan pada semester aktif, lalu `R_S = nilaiSikap / 100`. Kategori **Bolos** memiliki pengurangan 0 karena dampaknya hanya pada kriteria Kehadiran (alpa). Tanpa catatan, `nilaiSikap = 100` sehingga `R_S = 1`; ini adalah konsekuensi model catatan insidental, bukan predikat "Sangat Baik". Jumlah catatan hanya informasi pendukung, bukan kriteria SAW tambahan.

Nilai preferensi: `Vi = (R_A × 4/13) + (R_K × 4/13) + (R_S × 5/13)`

Klasifikasi (interval, dapat dikonfigurasi):

- `0.67 <= Vi <= 1.00` → **Baik / Aman**
- `0.34 <= Vi < 0.67` → **Perlu Perhatian**
- `0.00 <= Vi < 0.34` → **Berisiko / Butuh Tindak Lanjut**

Status khusus:

- **Data Belum Lengkap** — nilai akademik atau rekap kehadiran belum tersedia/lengkap pada semester aktif. Skor **tidak dihitung final** dan siswa **tidak** diklasifikasikan Berisiko. Siswa tanpa catatan sikap **tidak** masuk status ini.
- **ABK** — dikecualikan dari skoring otomatis dan tidak digabung dengan Data Belum Lengkap.

Bobot, interval klasifikasi, dan ambang rekomendasi **dapat dikonfigurasi ulang oleh Admin** dengan validasi jumlah bobot = 100%, urutan interval `Baik > Perhatian > Berisiko`, dan rentang ambang 0–1. Klasifikasi tetap tiga kategori; `intervalBerisikoBawah` dipakai sebagai penanda prioritas, bukan kategori keempat.

### Rekomendasi berbasis aturan (rule-based)

Ambang bawaan (dapat diubah Admin): akademik `< 0,65`, sikap `< 0,65`, kehadiran `< 0,80`; KKM mapel `70` dan ambang unggul `85` (skala 0–100).

- Akademik rendah → les/bimbingan tambahan + sorot mapel terlemah.
- Kehadiran rendah → investigasi penyebab ketidakhadiran + coaching orang tua.
- Sikap rendah → pendekatan personal/coaching ke siswa & orang tua.
- Rata-rata mapel `< KKM` → bimbingan tambahan pada mapel tersebut; `>= ambang unggul` → pengayaan/pendalaman.
- Skor di bawah `intervalBerisikoBawah` → kalimat prioritas tindak lanjut intensif (kategori tetap tiga).
- Dua kriteria rendah atau lebih → tipe **`gabungan`**, semua rekomendasi yang relevan ditampilkan.
- Data Belum Lengkap → minta pelengkapan data, bukan label Berisiko.
- Status ABK → dikecualikan dari klasifikasi otomatis, tampilkan catatan pendekatan pembelajaran khusus.

Keputusan final kebijakan Tahap 1 dirangkum di [`docs/keputusan-tahap-1.txt`](docs/keputusan-tahap-1.txt).

---

## Batasan (Versi Awal)

- Analisis tren lintas semester belum termasuk (future work).
- Siswa tidak punya akun/akses ke sistem.
- Tidak ada integrasi langsung ke E-Rapor Kemendikdasmen (input nilai manual).
- Belum ada kalender hari sekolah eksplisit; denominator kehadiran memakai tanggal yang tercatat pada semester aktif dan validasi cakupan per siswa.
- Tanpa catatan sikap di semester aktif, skor sikap bernilai 100 (`R_S = 1`) karena model hanya mencatat kejadian; tidak ada predikat/konfirmasi pemantauan.
- Angka pengurangan per kategori saat ini masih **konfigurasi teknis sementara**, bukan angka resmi kepala sekolah (lihat `server/src/config/sikap.js`).
- Notifikasi WhatsApp memakai **Fonnte** (bukan WhatsApp Business API resmi).
- Data kesehatan & ekstrakurikuler tidak dicakup.

---

*Sistem Informasi Monitoring dan Rekomendasi Perkembangan Siswa Berbasis Website — SD Negeri 4 Keling, Kabupaten Jepara.*
