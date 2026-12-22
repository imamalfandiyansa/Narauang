# SPEC.md — Cetak Biru Arsitektur Sistem Narauang

## 1. Ringkasan Proyek & Target Arsitektur
**Narauang** adalah aplikasi manajemen keuangan pribadi (*personal finance tracker*) berbasis dual-currency (`IDR` & `USD`), modular dashboard, analitik terfilter, dan gamifikasi harian.

### Prinsip Arsitektur Utama
1. **Client-Agnostic Backend (Siap Fase 2 Native/Flutter):** Seluruh skema tabel PostgreSQL, relasi, integritas saldo dompet (*database triggers*), Google OAuth, dan kebijakan keamanan *Row Level Security (RLS)* tinggal di Supabase. Frontend web hanyalah salah satu *client*. Saat berpindah ke aplikasi native di Fase 2, backend dipakai ulang 100% tanpa merombak database.
2. **Decoupled & Feature-Based Frontend:** Kode dipisahkan tegas menjadi 3 lapisan (**UI Murni**, **Logika Bisnis / Service**, dan **Akses Data / Repository**) serta dipecah berdasarkan fitur agar pembaruan UI, penambahan fitur, atau perubahan tema tidak saling merusak.
3. **Zero-Friction Dual Data Source (Cloud & Demo):** Akses data memakai pola *Repository Pattern* berbasis *interface* TypeScript yang identik untuk **Supabase** (akun Google) dan **LocalStorage** (Mode Demo 1-klik).

---

## 2. Tech Stack Fase 1 (Web App / PWA)

| Lapisan | Teknologi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Core Frontend** | React + Vite + TypeScript | Build cepat, *strict typing* mencegah bug kalkulasi nominal/mata uang, ekosistem matang. |
| **Styling** | Tailwind CSS (Class-based Dark Mode) | Konsisten lewat *design tokens* CSS Variables, ringan, mudah diintegrasikan dengan `DESIGN_SYSTEM.md`. |
| **Routing** | `react-router-dom` | Standar routing SPA React; wajib disertai `vercel.json` rewrite agar refresh rute tidak 404. |
| **Ikon** | `lucide-react` | Ringan (*tree-shakable*), konsisten, mendukung pemetaan nama ikon kategori secara dinamis. |
| **Grafik** | `recharts` | Deklaratif (berbasis komponen React), stabil di TypeScript, responsif via `<ResponsiveContainer>`, dan mudah diwarnai memakai CSS Variables Tailwind. |
| **PWA** | `vite-plugin-pwa` | Menghasilkan *Web App Manifest* dan *Service Worker* otomatis agar bisa di-install di Android & Desktop. |
| **Backend & Auth** | Supabase (PostgreSQL + Google OAuth + RLS) | Relational DB kuat untuk presisi uang (`NUMERIC`), keamanan level baris, dan SDK resmi tersedia untuk Web maupun Flutter. |
| **Hosting** | GitHub + Vercel | CI/CD otomatis per *push* ke branch utama. |

---

## 3. Struktur Folder (*Feature-Based Architecture*)

Struktur ini memisahkan komponen tampilan murni dari logika fitur dan implementasi database (analogi di Java: seperti memisahkan `ui/view`, `service`, `repository/dao`, dan `model`).

```text
narauang/
├── docs/
│   ├── SPEC.md                 # Dokumen arsitektur ini
│   ├── DATABASE.sql            # Skrip DDL, Trigger, RLS, dan Seed Supabase
│   ├── TYPES.ts                # Kontrak tipe data & interface Repository
│   └── DESIGN_SYSTEM.md        # Panduan visual & token warna (dari Agent 2)
├── public/                     # Ikon PWA (192x192, 512x512), favicon
├── vercel.json                 # Rewrite rule SPA untuk Vercel
└── src/
    ├── app/
    │   ├── App.tsx             # Root providers (Theme, Auth, Repository, Router)
    │   ├── router.tsx          # Definisi seluruh rute & ProtectedRoute
    │   └── layout/
    │       ├── AppShell.tsx    # Pembungkus layout responsif (Desktop vs Mobile)
    │       ├── Sidebar.tsx     # Navigasi samping (Desktop)
    │       ├── BottomNav.tsx   # Navigasi bawah + tombol tambah cepat (Mobile)
    │       └── DemoBanner.tsx  # Indikator bahwa user sedang di Mode Demo
    │
    ├── components/
    │   └── ui/                 # LAPISAN UI MURNI (Stateless / Presentational)
    │       ├── Button.tsx      # Tidak boleh memanggil API/Supabase secara langsung
    │       ├── Card.tsx        # Menerima props data & styling token dari DESIGN_SYSTEM
    │       ├── Modal.tsx
    │       ├── Drawer.tsx
    │       ├── Input.tsx
    │       ├── Select.tsx
    │       ├── Badge.tsx
    │       ├── Switch.tsx
    │       └── CategoryIcon.tsx # Mapper string nama ikon -> komponen lucide-react
    │
    ├── types/
    │   └── index.ts            # Implementasi langsung dari docs/TYPES.ts
    │
    ├── lib/
    │   ├── supabase.ts         # Inisialisasi Supabase client
    │   ├── currency.ts         # Utilitas format IDR/USD & konversi kurs manual
    │   ├── date.ts             # Utilitas tanggal lokal (YYYY-MM-DD, kalender minggu/bulan)
    │   └── demoSeed.ts         # Generator data contoh realistis untuk Mode Demo
    │
    ├── repositories/           # LAPISAN AKSES DATA (Data Layer)
    │   ├── RepositoryContext.tsx # Menyuntikkan SupabaseRepo atau DemoRepo (Dependency Injection)
    │   ├── supabase/
    │   │   ├── SupabaseWalletRepo.ts
    │   │   ├── SupabaseCategoryRepo.ts
    │   │   ├── SupabaseTransactionRepo.ts
    │   │   ├── SupabasePreferencesRepo.ts
    │   │   └── SupabaseGamificationRepo.ts
    │   └── demo/
    │       ├── DemoStorage.ts  # Helper baca/tulis localStorage (key: narauang_demo_v1)
    │       ├── DemoWalletRepo.ts
    │       ├── DemoCategoryRepo.ts
    │       ├── DemoTransactionRepo.ts
    │       ├── DemoPreferencesRepo.ts
    │       └── DemoGamificationRepo.ts
    │
    ├── services/               # LAPISAN LOGIKA BISNIS (Business Logic Layer)
    │   ├── transactionService.ts  # Validasi transaksi, transfer lintas kurs, trigger check-in
    │   ├── analyticsService.ts    # Agregasi chart, filter mata uang/dompet, konversi IDR
    │   └── gamificationService.ts # Hitung streak, XP, level, dan evaluasi syarat badge
    │
    └── features/               # MODUL PER FITUR (Self-contained)
        ├── auth/               # LoginPage, AuthContext, tombol Google & Mode Demo
        ├── home/               # HomePage, WidgetRenderer, CustomizeHomeModal, 6 widget
        ├── transactions/       # TransactionsPage, TransactionFormModal, TransactionList
        ├── calendar/           # CalendarPage, CashflowCalendar (mode 1 minggu & 1 bulan)
        ├── analytics/          # AnalyticsPage, FilterBar, IncomeExpenseChart, CategoryDonut
        ├── wallets/            # WalletsPage, WalletFormModal, TransferModal
        ├── categories/         # CategoriesPage, CategoryFormModal, SubcategoryBreakdown
        ├── gamification/       # GamificationPage, StreakCard, NoSpendButton, BadgeGrid
        └── settings/           # SettingsPage (Tema, Kurs USD->IDR, Reset Demo, Logout)
```

---

## 4. Pemisahan Lapisan: UI vs Logic vs Data (*Repository Pattern*)

Agar kode mudah dipahami, diuji, dan diperluas, aliran data selalu satu arah:

```text
[Feature Page / Widget]  -->  [Service Layer]  -->  [Repository Interface]
    (Tampilan & State)        (Aturan Bisnis)          /              \
                                             [SupabaseRepo]      [DemoLocalRepo]
                                              (Cloud Auth)       (LocalStorage)
```

### Kontrak & Tanggung Jawab Tiap Lapisan
1. **UI Layer (`components/ui/` & `features/*/components/`):**
   - Komponen di `components/ui/` **dilarang** mengimpor `supabase.ts` atau `localStorage`.
   - Halaman di `features/` hanya memanggil *custom hooks* / *services* dan menampilkan data lewat komponen UI.
2. **Service Layer (`services/`):**
   - Menampung aturan bisnis yang harus identik di Mode Cloud dan Mode Demo, antara lain:
     - Validasi transaksi transfer (dompet asal ≠ tujuan; jika mata uang sama, `destination_amount = amount`; jika berbeda, wajib input `destination_amount` valid).
     - Agregasi analitik lintas mata uang memakai `usd_to_idr_rate` dari `user_preferences`.
     - **Evaluasi Gamifikasi (Keputusan Opsi A):** Setiap kali transaksi dibuat atau tombol *No-Spend Day* ditekan, `gamificationService` mencatat *daily check-in*, menghitung ulang *streak*, menambah XP/Level, dan mengecek apakah ada *badge* baru yang terbuka.
3. **Repository Layer (`repositories/`):**
   - Menerapkan *interface* `INarauangRepository` (didefinisikan di `docs/TYPES.ts`).
   - `RepositoryContext` bertindak sebagai *Dependency Injection* container:
     - Jika sesi adalah **Google Auth** -> menyediakan instance `SupabaseRepository`.
     - Jika sesi adalah **Mode Demo** -> menyediakan instance `DemoLocalRepository`.
   - **Penting untuk Konsistensi Saldo (Keputusan Opsi A):**
     - Pada `SupabaseRepository`, kolom `wallets.current_balance` diperbarui otomatis oleh **PostgreSQL Trigger** saat transaksi di-`INSERT`/`UPDATE`/`DELETE`.
     - Pada `DemoLocalRepository`, mutasi saldo `wallets.current_balance` dieksekusi di dalam method `DemoTransactionRepo` dengan rumus matematis yang 100% identik dengan trigger PostgreSQL.

---

## 5. Keputusan Arsitektur Domain (Terkunci)

1. **Single-Row Transfer (Lintas Mata Uang):**
   - Transaksi `transfer` disimpan sebagai **1 baris** di tabel `transactions` dengan kolom `wallet_id` (asal), `amount` (nominal keluar dalam mata uang asal), `destination_wallet_id` (tujuan), dan `destination_amount` (nominal masuk dalam mata uang tujuan).
   - *Manfaat:* Operasi atomik (tidak ada transfer timpang), edit/hapus cukup 1 query, dan selisih kurs tercatat akurat.
2. **Trigger-Maintained Wallet Balance:**
   - Tabel `wallets` menyimpan `initial_balance` dan `current_balance`.
   - `current_balance` selalu dijaga sinkron oleh trigger database (`trg_sync_wallet_balance`) di Supabase, sehingga pembacaan saldo di Home sangat cepat tanpa *full-scan* tabel transaksi.
3. **Copy-on-Signup untuk Kategori Bawaan:**
   - Saat pengguna baru mendaftar lewat Google Auth, trigger PostgreSQL (`handle_new_user`) otomatis membuatkan:
     - 3 dompet awal (`Cash` IDR, `Bank / E-Wallet` IDR, `Investasi USD` USD),
     - 10 kategori induk + sub-kategori bawaan dengan ikon `lucide-react` & warna,
     - `user_preferences` default (urutan 6 widget Home, tema sistem, kurs default USD→IDR),
     - `gamification_profiles` awal (Level 1, XP 0, Streak 0).
   - Pengguna bebas mengubah, mengganti ikon, atau menghapus kategori bawaan miliknya tanpa mengganggu pengguna lain.

---

## 6. Daftar Halaman, Rute & Navigasi Responsif

### Peta Rute (`src/app/router.tsx`)

| Rute | Halaman | Akses | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `/login` | `LoginPage` | Publik | Login Google OAuth & tombol 1-klik **Mode Demo**. |
| `/` | `HomePage` | Terproteksi | Dashboard modular berisi hingga 6 widget aktif sesuai urutan `user_preferences.home_widgets` + tombol "Atur Home". |
| `/transactions` | `TransactionsPage` | Terproteksi | Daftar transaksi lengkap, pencarian, filter dompet/tipe/tanggal, edit & hapus transaksi. |
| `/calendar` | `CalendarPage` | Terproteksi | Kalender Arus Kas 1 bulan penuh + rincian transaksi saat tanggal diklik. |
| `/analytics` | `AnalyticsPage` | Terproteksi | Grafik Pemasukan vs Pengeluaran (mingguan/bulanan) & Donut Pengeluaran **Kategori Induk** dengan filter cepat Mata Uang (`IDR` / `USD` / `Gabungan`) & Dompet. |
| `/wallets` | `WalletsPage` | Terproteksi | Daftar dompet (`IDR`/`USD`), tambah/edit dompet, dan aksi Transfer antar dompet. |
| `/categories` | `CategoriesPage` | Terproteksi | Kelola Kategori Induk & Sub-Kategori (ikon + warna) serta tab/panel **Rincian Pengeluaran per Sub-Kategori**. |
| `/achievements` | `GamificationPage` | Terproteksi | Ringkasan Streak, tombol *No-Spend Day*, progres XP & Level, dan galeri Badge (terkunci & terbuka). |
| `/settings` | `SettingsPage` | Terproteksi | Pengaturan tema (Light/Dark/System), kurs manual USD→IDR, reset data Mode Demo, dan Logout. |

### Perilaku Navigasi & Komponen Responsif
* **Desktop (`md` / `>= 768px`):**
  * **Sidebar Kiri** menampilkan seluruh menu utama (`Home`, `Transaksi`, `Kalender`, `Analitik`, `Dompet`, `Kategori`, `Pencapaian`, `Pengaturan`) dan tombol utama **`+ Catat Transaksi`** di bagian atas.
  * Widget **Kalender Arus Kas** di Home langsung tampil dalam mode **1 bulan penuh**.
* **Mobile (`< 768px`):**
  * **Bottom Navigation Bar** berisi 5 slot ergonomis:
    1. `Home` (`/`)
    2. `Transaksi` (`/transactions`)
    3. **`+` (Tombol Tengah / FAB)** — membuka modal/drawer Catat Transaksi (`Pemasukan`, `Pengeluaran`, `Transfer`).
    4. `Analitik` (`/analytics`)
    5. `Menu` — membuka *Bottom Drawer* berisi tautan ke `Dompet`, `Kategori`, `Kalender`, `Pencapaian`, dan `Pengaturan`.
  * Widget **Kalender Arus Kas** di Home tampil ringkas **1 minggu (Sen–Min)** agar hemat layar; menekan tombol "Lihat Sebulan" atau memperluas widget akan membuka tampilan 1 bulan penuh (`/calendar` atau mode ekspansi).
* **Kustomisasi Home (MVP Stabil):**
  * Menggunakan modal/drawer **"Atur Home"** dengan toggle **Tampilkan/Sembunyikan** dan tombol **Geser Atas/Bawah (↑/↓)** untuk tiap widget (menghindari konflik *touch-scroll* drag-and-drop di mobile; mudah ditingkatkan ke *drag-and-drop* di iterasi berikutnya).

---

## 7. Panduan Integrasi `DESIGN_SYSTEM.md` (Agent 2) Tanpa Bentrok

Untuk memastikan Agent 2 dapat merancang estetika, palet warna, tipografi, dan *Light/Dark Mode* tanpa merusak arsitektur atau logika:

1. **Kontrak CSS Variables (Semantic Tokens):**
   - Seluruh warna dan gaya visual wajib dikendalikan melalui *semantic CSS custom properties* di `src/index.css` (misalnya `--bg-canvas`, `--bg-surface`, `--text-primary`, `--text-muted`, `--border-subtle`, `--accent-primary`, `--semantic-income`, `--semantic-expense`, `--semantic-transfer`).
   - Kelas warna Tailwind dipetakan ke variabel tersebut di konfigurasi Tailwind (`tailwind.config.ts` / `@theme` CSS).
2. **Dark Mode Berbasis Kelas (`.dark`):**
   - `ThemeProvider` menambahkan/menghapus kelas `dark` pada elemen `<html>` berdasarkan nilai `user_preferences.theme` (`'light' | 'dark' | 'system'`).
   - Jangan pernah melakukan *hardcode* warna gelap/terang seperti `bg-white` atau `text-black` secara langsung di file `features/`; selalu gunakan token semantik (`bg-surface`, `text-primary`) atau komponen dari `components/ui/`.
3. **Batas Wewenang File:**
   - **Agent 2 (`DESIGN_SYSTEM.md`)** menentukan: nilai token warna Light & Dark, skala tipografi (termasuk penggunaan `tabular-nums` untuk seluruh angka nominal uang agar rata), *spacing*, *border-radius*, bayangan (*elevation*), dan spesifikasi tampilan komponen di `src/components/ui/`.
   - **Struktur Data & Logika** (`types/`, `repositories/`, `services/`) tidak boleh diubah demi kebutuhan styling.
4. **Konfigurasi Warna Grafik (Recharts):**
   - Warna garis/batang pada grafik *Income vs Expense* membaca langsung CSS Variables (`var(--semantic-income)`, `var(--semantic-expense)`), sedangkan warna irisan *Donut Chart* membaca kolom `category.color` dari database sehingga tetap kontras di Light maupun Dark Mode.