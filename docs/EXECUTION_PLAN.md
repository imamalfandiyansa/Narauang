# EXECUTION_PLAN.md — Rencana Eksekusi 5 Fase (Antigravity CLI)

Dokumen ini menjadi panduan eksekusi bertahap bagi **Antigravity CLI** berdasarkan cetak biru `docs/SPEC.md`, `docs/DATABASE.sql`, `docs/TYPES.ts`, dan `docs/DESIGN_SYSTEM.md`.

## Aturan Main Eksekusi
1. **1 Fase = 1 Git Commit:** Jangan lanjut ke fase berikutnya sebelum seluruh kriteria *Definition of Done (DoD)* fase berjalan lulus (`npm run build` tanpa error TypeScript).
2. **Jangan Langgar Batas Lapisan:** Komponen di `src/components/ui/` tidak boleh mengimpor Supabase/localStorage. Semua akses data wajib lewat `RepositoryContext`.
3. **Jadwal Target (22–25 Desember 2026):**
   - **Fase 1:** Selasa malam, 22 Des 2026
   - **Fase 2:** Rabu pagi–siang, 23 Des 2026
   - **Fase 3:** Rabu malam–Kamis pagi, 24 Des 2026
   - **Fase 4:** Kamis siang–malam, 24 Des 2026
   - **Fase 5:** Jumat, 25 Des 2026 (buffer & deploy final)

---

## Fase 1 — Pondasi Proyek, Design Tokens, Autentikasi & AppShell Responsif
**Target:** Selasa malam, 22 Des 2026  
**Pesan Commit:** `feat(core): setup project foundation, ui primitives, auth, and responsive appshell`

### Daftar File yang Dibuat / Diubah
* **Konfigurasi Proyek:**
  * `package.json` (dependensi: `react`, `react-router-dom`, `lucide-react`, `recharts`, `@supabase/supabase-js`, `tailwindcss`, `vite-plugin-pwa`)
  * `vite.config.ts` (konfigurasi dasar Vite + plugin PWA)
  * `vercel.json` (SPA rewrite `/(.*) -> /index.html`)
  * `.env.example` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`)
  * `src/index.css` (definisi *semantic CSS variables* Light & Dark mode dari `DESIGN_SYSTEM.md` + utilitas `tabular-nums`)
* **Kontrak & Utilitas Dasar:**
  * `src/types/index.ts` (salinan 1:1 dari `docs/TYPES.ts`)
  * `src/lib/supabase.ts` (inisialisasi Supabase client)
  * `src/lib/currency.ts` (format IDR/USD & konversi kurs)
  * `src/lib/date.ts` (helper format `YYYY-MM-DD`, rentang minggu & bulan lokal)
* **Lapisan UI Murni (`src/components/ui/`):**
  * `Button.tsx`, `Card.tsx`, `Modal.tsx`, `Drawer.tsx`, `Input.tsx`, `Select.tsx`, `Badge.tsx`, `Switch.tsx`, `CategoryIcon.tsx`
* **Autentikasi, Tema & Layout:**
  * `src/features/auth/AuthContext.tsx` (dukungan Supabase Google OAuth & Mode Demo 1-klik)
  * `src/features/auth/LoginPage.tsx`
  * `src/app/ThemeProvider.tsx` (toggle kelas `.dark` di `<html>`)
  * `src/app/layout/AppShell.tsx`, `Sidebar.tsx`, `BottomNav.tsx`, `DemoBanner.tsx`
  * `src/app/router.tsx` (semua rute dengan *placeholder page* sementara + `ProtectedRoute`)
  * `src/app/App.tsx`

### Definition of Done (DoD)
- [ ] `npm run build` dan `tsc --noEmit` lulus tanpa error.
- [ ] Halaman `/login` menampilkan tombol **Masuk dengan Google** dan tombol 1-klik **Coba Mode Demo**.
- [ ] Masuk lewat Mode Demo langsung membuka layout utama disertai `DemoBanner`.
- [ ] Navigasi otomatis berubah antara **Sidebar Kiri** (Desktop `>= 768px`) dan **Bottom Nav + tombol `+` + Menu Drawer** (Mobile `< 768px`).
- [ ] Perpindahan Light Mode & Dark Mode bekerja tanpa warna yang saling bertabrakan.

---

## Fase 2 — Repository Pattern (Supabase + Demo), Dompet & Kategori 2 Tingkat
**Target:** Rabu pagi–siang, 23 Des 2026  
**Pesan Commit:** `feat(data): implement supabase & demo repositories with wallets and 2-level categories`

### Prasyarat Manual Sebelum Kode Dijalankan
* Jalankan seluruh isi `docs/DATABASE.sql` di **Supabase SQL Editor**.
* Aktifkan **Google OAuth Provider** di Supabase Authentication dan tambahkan *Redirect URL* (`http://localhost:5173` & domain Vercel nanti).

### Daftar File yang Dibuat / Diubah
* **Mode Demo LocalStorage:**
  * `src/lib/demoSeed.ts` (generator data awal realistis: 3 dompet IDR/USD, 10 kategori induk + sub-kategori, ~25 transaksi 30 hari terakhir termasuk 1 transfer IDR→USD, data check-in & badge contoh)
  * `src/repositories/demo/DemoStorage.ts` (helper baca/tulis kunci `narauang_demo_v1`)
  * `src/repositories/demo/DemoWalletRepo.ts`
  * `src/repositories/demo/DemoCategoryRepo.ts`
  * `src/repositories/demo/DemoTransactionRepo.ts` (menerapkan rumus update `current_balance` identik dengan trigger PostgreSQL)
  * `src/repositories/demo/DemoPreferencesRepo.ts`
  * `src/repositories/demo/DemoGamificationRepo.ts`
* **Supabase Repository:**
  * `src/repositories/supabase/SupabaseWalletRepo.ts`
  * `src/repositories/supabase/SupabaseCategoryRepo.ts`
  * `src/repositories/supabase/SupabaseTransactionRepo.ts`
  * `src/repositories/supabase/SupabasePreferencesRepo.ts`
  * `src/repositories/supabase/SupabaseGamificationRepo.ts`
  * *(Catatan: pastikan setiap kolom `NUMERIC` dikonversi eksplisit dengan `Number(...)`)*
* **Dependency Injection:**
  * `src/repositories/RepositoryContext.tsx` (memilih `SupabaseRepository` atau `DemoLocalRepository` sesuai `AuthContext.mode`)
* **Fitur Dompet & Kategori:**
  * `src/features/wallets/WalletsPage.tsx`
  * `src/features/wallets/WalletFormModal.tsx`
  * `src/features/categories/CategoriesPage.tsx`
  * `src/features/categories/CategoryFormModal.tsx` (dukung pilih induk opsional, ikon `lucide-react`, & warna)

### Definition of Done (DoD)
- [ ] Login Google pertama kali otomatis membuatkan 3 dompet awal, kategori bawaan, preferensi, dan profil gamifikasi lewat trigger `handle_new_user`.
- [ ] CRUD Dompet (`IDR` & `USD`, tambah/edit/arsip/hapus) berfungsi penuh di Mode Demo dan Akun Google.
- [ ] CRUD Kategori Induk & Sub-Kategori (maksimal 2 tingkat, ikon + warna) berfungsi penuh di Mode Demo dan Akun Google.
- [ ] Perubahan data tetap tersimpan setelah *hard refresh* browser di kedua mode.

---

## Fase 3 — Transaksi Inti, Transfer Lintas Mata Uang & Kalender Arus Kas
**Target:** Rabu malam–Kamis pagi, 24 Des 2026  
**Pesan Commit:** `feat(transactions): add transactions crud, cross-currency transfer, and cashflow calendar`

### Daftar File yang Dibuat / Diubah
* **Service Layer:**
  * `src/services/transactionService.ts` (validasi DTO, aturan transfer mata uang sama vs berbeda, helper relasi `TransactionWithRelations`)
* **Fitur Transaksi:**
  * `src/features/transactions/TransactionFormModal.tsx` (3 tab: `Pengeluaran`, `Pemasukan`, `Transfer`; form transfer otomatis menampilkan input `destination_amount` & estimasi kurs jika mata uang asal ≠ tujuan; terhubung ke tombol `+` di Sidebar & BottomNav)
  * `src/features/transactions/TransactionList.tsx` (komponen daftar transaksi reusable)
  * `src/features/transactions/TransactionsPage.tsx` (pencarian teks, filter tipe, dompet, & rentang tanggal, aksi edit & hapus)
* **Fitur Kalender Arus Kas:**
  * `src/features/calendar/CashflowCalendar.tsx` (mendukung prop `mode: 'week' | 'month'`, menampilkan ringkasan pemasukan & pengeluaran per tanggal, serta penanda *No-Spend Day*)
  * `src/features/calendar/DayTransactionsPanel.tsx` (menampilkan rincian transaksi pada tanggal yang diklik)
  * `src/features/calendar/CalendarPage.tsx` (tampilan penuh 1 bulan + navigasi bulan sebelumnya/berikutnya)

### Definition of Done (DoD)
- [ ] Menambah, mengedit, dan menghapus transaksi `income` dan `expense` langsung memperbarui `current_balance` dompet secara akurat di Supabase maupun Mode Demo.
- [ ] Transaksi `transfer` lintas mata uang (mis. Rp 1.600.000 dari Bank IDR → $100 ke Investasi USD) memotong saldo asal sebesar 1.600.000 IDR dan menambah saldo tujuan sebesar 100 USD, serta pulih akurat jika diedit atau dihapus.
- [ ] Di `/calendar`, mengklik tanggal mana pun menampilkan daftar transaksi pada tanggal tersebut.
- [ ] Komponen `CashflowCalendar` dapat dirender bersih baik dalam mode `week` (7 hari) maupun `month` (1 bulan penuh).

---

## Fase 4 — Analitik Terfilter, Gamifikasi & Customizable Home (ala Cashew)
**Target:** Kamis siang–malam, 24 Des 2026  
**Pesan Commit:** `feat(dashboard): add filtered analytics, gamification engine, and customizable home`

### Daftar File yang Dibuat / Diubah
* **Service Layer Analitik & Gamifikasi:**
  * `src/services/analyticsService.ts` (agregasi grafik mingguan/bulanan, filter `IDR` / `USD` / `COMBINED_IDR` memakai `usd_to_idr_rate`, filter dompet, agregasi Donut khusus **Kategori Induk**, serta rincian **Sub-Kategori** untuk halaman Kategori)
  * `src/services/gamificationService.ts` (catat check-in harian otomatis saat transaksi dibuat, fungsi `markNoSpendDay`, hitung `current_streak` / `longest_streak`, XP & rumus Level, serta evaluasi 8 badge bawaan)
* **Fitur Analitik & Rincian Sub-Kategori:**
  * `src/features/analytics/AnalyticsFilterBar.tsx` (filter cepat Mata Uang & Dompet + periode Mingguan/Bulanan)
  * `src/features/analytics/IncomeExpenseChart.tsx` (Recharts Bar/Area chart responsif dengan CSS Variables)
  * `src/features/analytics/CategoryDonutChart.tsx` (Recharts Donut chart khusus Kategori Induk)
  * `src/features/analytics/AnalyticsPage.tsx`
  * `src/features/categories/SubcategoryBreakdown.tsx` (diintegrasikan ke tab/panel di `CategoriesPage`)
* **Fitur Gamifikasi:**
  * `src/features/gamification/StreakCard.tsx` (tampilkan streak, XP bar, level, & tombol **No-Spend Day**)
  * `src/features/gamification/BadgeGrid.tsx` (daftar 8 badge terkunci/terbuka beserta progres)
  * `src/features/gamification/GamificationPage.tsx`
* **Fitur Customizable Home:**
  * `src/features/home/widgets/BalanceSummaryWidget.tsx` (saldo terpisah IDR & USD + toggle estimasi gabungan ke IDR)
  * `src/features/home/widgets/CashflowCalendarWidget.tsx` (Mobile: 1 minggu + tombol perluas 1 bulan; Desktop: 1 bulan penuh)
  * `src/features/home/widgets/IncomeExpenseWidget.tsx`
  * `src/features/home/widgets/CategoryDonutWidget.tsx`
  * `src/features/home/widgets/GamificationStreakWidget.tsx`
  * `src/features/home/widgets/RecentTransactionsWidget.tsx`
  * `src/features/home/CustomizeHomeModal.tsx` (toggle tampil/sembunyi & tombol geser urutan ↑/↓; otomatis menyetel `has_customized_home = true` dan memicu badge `home_customizer`)
  * `src/features/home/HomePage.tsx` (merender widget aktif berdasarkan `user_preferences.home_widgets`)

### Definition of Done (DoD)
- [ ] Seluruh 6 widget Home muncul sesuai urutan `user_preferences.home_widgets`, dan perubahan urutan/visibilitas tersimpan persisten di database (serta sinkron antar perangkat untuk akun Google).
- [ ] Widget Kalender di Home otomatis tampil **1 minggu** di layar mobile dan bisa diperluas ke **1 bulan penuh**, sedangkan di desktop langsung tampil **1 bulan penuh**.
- [ ] Filter cepat grafik (`IDR` | `USD` | `Gabungan` & pilihan Dompet) langsung memperbarui grafik Pemasukan vs Pengeluaran dan Donut Kategori Induk secara konsisten.
- [ ] Rincian pengeluaran per Sub-Kategori dapat dilihat di halaman `/categories`.
- [ ] Mencatat transaksi pertama atau menekan tombol **No-Spend Day** menaikkan streak `+1`, menambah XP, dan membuka badge yang memenuhi syarat (termasuk `first_tx`, `first_usd_tx`, `home_customizer`, `wallet_collector`).

---

## Fase 5 — Pengaturan, Integrasi Final Design System, PWA & Deploy Vercel
**Target:** Jumat, 25 Des 2026  
**Pesan Commit:** `chore(release): add settings, polish design system, finalize pwa and deploy`

### Daftar File yang Dibuat / Diubah
* **Fitur Pengaturan:**
  * `src/features/settings/SettingsPage.tsx` (pilih Tema Light/Dark/System, ubah kurs manual USD→IDR, tombol **Reset Data Demo** khusus Mode Demo, info akun & Logout)
* **Polish Visual & UX (`DESIGN_SYSTEM.md`):**
  * Audit `src/index.css` dan seluruh komponen `src/components/ui/` agar 100% selaras dengan spesifikasi Agent 2 (`DESIGN_SYSTEM.md`).
  * Tambahkan *loading skeleton*, *empty state* informatif, dan notifikasi *toast* ringan (mis. saat transaksi tersimpan atau badge baru terbuka).
* **PWA & Dokumentasi Portofolio:**
  * `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/favicon.svg`
  * Finalisasi manifest di `vite.config.ts` (`name: "Narauang"`, `display: "standalone"`, `theme_color`, `background_color`)
  * `README.md` (ringkasan fitur, diagram arsitektur singkat, cara menjalankan lokal, tautan live Vercel)

### Definition of Done (DoD)
- [ ] Mengubah kurs manual USD→IDR di `/settings` langsung memperbarui kalkulasi estimasi total saldo gabungan di Home dan grafik mode `Gabungan (ke IDR)`.
- [ ] Tombol **Reset Data Demo** mengembalikan data contoh ke kondisi awal tanpa error.
- [ ] Aplikasi berhasil di-deploy ke **Vercel**, seluruh rute aman saat di-refresh (tidak 404), dan Google OAuth berjalan lancar di domain produksi.
- [ ] Aplikasi lolos uji *Install PWA* di **Android (Chrome)** dan **Desktop (Linux/Windows)** serta nyaman dipakai tanpa *horizontal scroll* liar di layar sempit.