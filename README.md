# Narauang

Aplikasi web (PWA) pencatat keuangan pribadi dengan dukungan dua mata uang (**IDR** dan **USD**). Dibuat agar pencatatan arus kas harian, pemisahan saldo antar dompet, dan pemantauan pengeluaran tetap rapi digunakan di desktop maupun ponsel.

**Live Demo:** [narauang.vercel.app](https://narauang.vercel.app/)  
Ingin langsung mencoba tanpa login? Klik **Coba Mode Demo** di halaman masuk (data contoh tersimpan lokal di browser dan bisa dibersihkan kapan saja).

## Tampilan Aplikasi

### Desktop (Light & Dark Mode)

| Light Mode (Warm Sage) | Dark Mode (Charcoal-Emerald) |
| :---: | :---: |
| <img src="docs/screenshots/desktop-light.png" alt="Light Mode" /> | <img src="docs/screenshots/desktop-dark.png" alt="Dark Mode" /> |

### Mobile / PWA

| Dashboard Mobile | Catat Transaksi & Custom Picker |
| :---: | :---: |
| <img src="docs/screenshots/mobile-home.png" width="260" alt="Dashboard Mobile" /> | <img src="docs/screenshots/mobile-transaction.png" width="260" alt="Catat Transaksi Mobile" /> |

## Fitur

- **Dompet Dual-Currency (IDR & USD):** Pemisahan dompet tunai, rekening bank, e-wallet, dan investasi USD lengkap dengan preset kartu bank/e-wallet Indonesia, arsip dompet, serta estimasi saldo gabungan memakai kurs USD–IDR otomatis yang tetap bisa disesuaikan manual.
- **Transaksi & Transfer Lintas Mata Uang:** Mencatat pemasukan, pengeluaran, serta transfer antar dompet (termasuk konversi IDR ↔ USD). Perubahan saldo dompet disinkronkan langsung di sisi database melalui trigger PostgreSQL.
- **Kategori 2 Tingkat & Kalender Arus Kas:** Pengelompokan kategori induk dan sub-kategori kustom, dipadukan dengan kalender arus kas untuk memantau pemasukan dan pengeluaran harian per mata uang.
- **Dashboard Home Modular:** Widget di beranda dapat diaktifkan, disembunyikan, dan diurutkan ulang lewat *drag-and-drop*. Pengguna baru memulai dengan 4 widget inti yang ringkas beserta panduan singkat 4 langkah.
- **Analitik & Gamifikasi di Profil:** Grafik perbandingan pemasukan-pengeluaran, rincian kategori, streak harian, klaim *No-Spend Day*, XP/level, dan 8 badge pencapaian, digabung bersama pengaturan nickname dan foto profil.
- **Mode Demo, Reset Akun, & PWA:** Login menggunakan Google OAuth dengan alternatif Mode Demo lokal, fitur reset seluruh data akun melalui PostgreSQL RPC, dukungan tema terang/gelap, dan dapat dipasang sebagai PWA di ponsel.

## Teknologi

| Bagian | Teknologi |
| :--- | :--- |
| Frontend | React, TypeScript, Vite, Tailwind CSS v4 |
| UI, Grafik, & Animasi | Framer Motion, Recharts, Lucide React, `@dnd-kit` |
| PWA | `vite-plugin-pwa` |
| Backend & Autentikasi | Supabase (PostgreSQL, Row Level Security, Triggers & RPC, Google OAuth) |
| Hosting | Vercel |

Logika integritas data—seperti sinkronisasi saldo dompet, validasi kategori maksimal 2 tingkat, isolasi data per pengguna (RLS), hingga reset data akun—ditempatkan di PostgreSQL/Supabase. Pendekatan ini menjaga backend tetap *client-agnostic* sehingga dapat digunakan ulang bila suatu saat dikembangkan ke aplikasi mobile native.

## Menjalankan Secara Lokal

### Prasyarat
- Node.js 18 atau lebih baru
- Proyek Supabase (untuk mode autentikasi Google & penyimpanan cloud)

### Langkah Setup

1. Clone repository dan pasang dependensi:
   ```bash
   git clone https://github.com/imamalfandiyansa/Narauang.git
   cd Narauang
   npm install
   ```

2. Siapkan database di Supabase:
   - Buka **Supabase SQL Editor** lalu jalankan isi berkas `docs/DATABASE.sql`.
   - Aktifkan provider **Google** di **Authentication → Providers** apabila ingin menggunakan login Google.

3. Buat berkas `.env.local` di root proyek:
   ```env
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<supabase-anon-or-publishable-key>
   ```

4. Jalankan server lokal:
   ```bash
   npm run dev
   ```

## Dokumentasi Teknis

Rancangan sistem dan skema database terdokumentasi di folder `docs/`:

- `docs/SPEC.md` — spesifikasi fungsional dan alur utama aplikasi
- `docs/DATABASE.sql` — skema tabel, indeks, trigger saldo, kebijakan RLS, dan data awal
- `docs/TYPES.ts` — definisi kontrak tipe TypeScript
- `docs/DESIGN_SYSTEM.md` — panduan warna, tipografi, dan komponen antarmuka
- `docs/EXECUTION_PLAN.md` — rincian tahapan pengerjaan proyek
