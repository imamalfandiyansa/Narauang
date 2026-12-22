# DESIGN_SYSTEM.md — Panduan Visual & UI Narauang

> **Tema Utama:** *Soft Neo-Brutalism Emerald* (Light Mode: Warm Sage & Emerald | Dark Mode: Deep Forest Green)  
> **Target Eksekutor:** Antigravity CLI (React + Vite + TypeScript + Tailwind CSS)  
> **Aturan Kunci:** Dokumen ini **hanya** mengatur lapisan visual, token CSS, dan komponen UI murni (`src/components/ui/`). Dilarang mengubah struktur data, rute, atau logika bisnis yang telah dikunci di `docs/SPEC.md`.

---

## 1. Identitas Visual & Prinsip "Soft Neo-Brutalism Emerald"

Narauang menggabungkan ketenangan palet hijau organik (*Finora* & *MindfulMe*), keteraturan *bento dashboard* (*Donezo* & *Finexy*), dan karakter taktil yang tegas dari *Soft Neo-Brutalism* (*Invezo* & *Neo-Brutalism UI*).

### Filosofi 3 Pilar
1. **Nyaman Dipakai Harian (Low Visual Fatigue):** Kanvas bukan putih menyilaukan (`#FFFFFF`) di Light Mode dan bukan hitam pekat (`#000000`) di Dark Mode. Kita menggunakan *Warm Sage Off-White* dan *Deep Forest Green*.
2. **Taktil & Berkarakter (Controlled Neo-Brutalism):** Menggunakan garis tepi tegas `1.5px` dan *hard offset shadow* tipis `2px 2px 0` secara selektif pada kartu utama, tombol, *switch*, dan elemen interaktif—memberi sensasi fisik yang memuaskan saat ditekan tanpa membuat layar mobile terasa sesak.
3. **Kejelasan Angka Finansial (Data-First):** Seluruh nominal `IDR` dan `USD`, persentase, serta tanggal kalender wajib memakai `tabular-nums` dan warna semantik yang kontras agar pengguna bisa memindai kondisi keuangan dalam hitungan detik.

### Aturan DO & DON'T untuk Antigravity CLI (Anti-"AI Slop")

| ✅ DO (Wajib Dilakukan) | ❌ DON'T (Dilarang Keras) |
| :--- | :--- |
| Gunakan **100% Semantic CSS Variables** (`bg-canvas`, `bg-surface`, `text-primary`, `border-strong`). | **Jangan pernah** *hardcode* warna seperti `bg-white`, `bg-black`, `text-gray-900`, atau `border-slate-200` di folder `features/`. |
| Gunakan **hard offset shadow** (`var(--shadow-neo)`) untuk elemen interaktif & kartu utama. | Jangan gunakan *drop shadow* buram berlebihan (`shadow-xl`, `shadow-2xl`) atau efek *glassmorphism* (`backdrop-blur`) di kartu biasa. |
| Gunakan warna solid yang tenang atau gradien hijau sangat halus khusus di Hero Balance Card. | Jangan gunakan gradien neon pelangi, warna ungu/cyan generik khas AI, atau aksen terlalu mencolok. |
| Terapkan `tabular-nums` pada **semua** angka uang, persentase, dan angka kalender. | Jangan biarkan angka uang bergeser lebarnya (*proportional numerals*) di daftar transaksi atau tabel. |
| Jaga *whitespace* lega (`p-4` hingga `p-5` pada kartu) dan maksimal 2 tingkat hierarki border (`1.5px` untuk fokus, `1px` untuk pemisah). | Jangan memberi border tebal `2px` + *hard shadow* ke setiap sub-elemen kecil di dalam kartu (membuat tampilan berisik). |

---

## 2. Design Tokens Lengkap (Light Mode & Dark Mode)

### A. Tabel Palet Warna & Kontras (WCAG AA+)

| Token CSS | Light Mode (Warm Sage) | Dark Mode (Deep Forest) | Fungsi & Catatan Aksesibilitas |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F4F7F4` | `#0B1A14` | Latar belakang utama halaman (*warm sage tint* / *deep forest*). |
| `--bg-surface` | `#FFFFFF` | `#12261E` | Permukaan kartu utama, sidebar, bottom nav, dan modal. |
| `--bg-surface-elevated` | `#EBF1EC` | `#1A352A` | Permukaan sekunder (kartu mini dompet, input pasif, hover item, pill track). |
| `--text-primary` | `#0F2419` | `#ECF5F0` | Teks utama, judul, nominal saldo (Kontras > 12:1 terhadap surface). |
| `--text-secondary` | `#3B5246` | `#A7C2B5` | Subjudul, deskripsi, label form, legenda grafik (Kontras > 6.5:1). |
| `--text-muted` | `#647A6F` | `#6E8E7E` | Placeholder, timestamp transaksi, label non-aktif (Kontras >= 4.5:1). |
| `--border-subtle` | `#D3DFD6` | `#234235` | Garis pemisah (*divider*), border kartu sekunder, garis grid grafik. |
| `--border-strong` | `#142E22` | `#406B58` | Border khas Soft Neo-Brutalism (`1.5px`) pada tombol, kartu utama, input fokus. |
| `--shadow-neo` | `2px 2px 0px #142E22` | `2px 2px 0px #050D0A` | *Hard offset shadow* tipis 2px yang terasa taktil di kedua mode. |
| `--accent-primary` | `#0E7C52` | `#24B47E` | Aksi utama (CTA), tab aktif, tombol `+`, *Hero Balance Card*. |
| `--accent-primary-hover` | `#0A6643` | `#1E9E6D` | State hover tombol utama. |
| `--accent-soft` | `#D7F2E5` | `#163B2C` | Latar badge aktif, highlight tanggal dipilih, ikon aktif. |
| `--text-on-accent` | `#FFFFFF` | `#071A12` | Teks di atas `--accent-primary` (Kontras > 5:1). |
| `--semantic-income` | `#0E8A58` | `#34D399` | Nominal pemasukan (`+`), batang grafik Income, indikator positif. |
| `--semantic-expense` | `#D94848` | `#F87171` | Nominal pengeluaran (`-`), batang grafik Expense, aksi hapus (*danger*). |
| `--semantic-transfer` | `#2563EB` | `#60A5FA` | Transaksi transfer antar dompet & badge kurs lintas mata uang. |
| `--semantic-streak` | `#D97706` | `#FBBF24` | Ikon api Streak, progres XP/Level, & badge *No-Spend Day*. |

### B. Kode `src/index.css` Siap Salin

> **Catatan untuk Antigravity CLI:** Salin blok berikut ke `src/index.css`. Menggunakan standar Tailwind CSS v4 (`@theme` & `@custom-variant dark`). Jika proyek menggunakan Tailwind v3, cukup petakan variabel CSS di `:root` dan `.dark` ini ke `theme.extend.colors` di `tailwind.config.ts`.

```css
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));

/* ==========================================================================
   NARAUANG DESIGN TOKENS (LIGHT MODE DEFAULT & DEEP FOREST DARK MODE)
   ========================================================================== */
:root {
  /* Surfaces */
  --bg-canvas: #F4F7F4;
  --bg-surface: #FFFFFF;
  --bg-surface-elevated: #EBF1EC;

  /* Typography */
  --text-primary: #0F2419;
  --text-secondary: #3B5246;
  --text-muted: #647A6F;

  /* Borders & Soft Neo-Brutalism Shadows */
  --border-subtle: #D3DFD6;
  --border-strong: #142E22;
  --shadow-neo: 2px 2px 0px #142E22;
  --shadow-neo-hover: 3px 3px 0px #142E22;

  /* Brand Accent (Emerald) */
  --accent-primary: #0E7C52;
  --accent-primary-hover: #0A6643;
  --accent-soft: #D7F2E5;
  --text-on-accent: #FFFFFF;

  /* Semantic Finance & Gamification */
  --semantic-income: #0E8A58;
  --semantic-income-soft: #DCFCE7;
  --semantic-expense: #D94848;
  --semantic-expense-soft: #FEE2E2;
  --semantic-transfer: #2563EB;
  --semantic-transfer-soft: #DBEAFE;
  --semantic-streak: #D97706;
  --semantic-streak-soft: #FEF3C7;
}

.dark {
  /* Surfaces (Deep Forest Green) */
  --bg-canvas: #0B1A14;
  --bg-surface: #12261E;
  --bg-surface-elevated: #1A352A;

  /* Typography */
  --text-primary: #ECF5F0;
  --text-secondary: #A7C2B5;
  --text-muted: #6E8E7E;

  /* Borders & Soft Neo-Brutalism Shadows */
  --border-subtle: #234235;
  --border-strong: #406B58;
  --shadow-neo: 2px 2px 0px #050D0A;
  --shadow-neo-hover: 3px 3px 0px #050D0A;

  /* Brand Accent (Mint Emerald) */
  --accent-primary: #24B47E;
  --accent-primary-hover: #1E9E6D;
  --accent-soft: #163B2C;
  --text-on-accent: #071A12;

  /* Semantic Finance & Gamification */
  --semantic-income: #34D399;
  --semantic-income-soft: #123628;
  --semantic-expense: #F87171;
  --semantic-expense-soft: #3B1A1D;
  --semantic-transfer: #60A5FA;
  --semantic-transfer-soft: #162942;
  --semantic-streak: #FBBF24;
  --semantic-streak-soft: #362811;
}

/* Pemetaan ke Utilitas Tailwind CSS */
@theme inline {
  --font-sans: 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;

  --color-canvas: var(--bg-canvas);
  --color-surface: var(--bg-surface);
  --color-surface-elevated: var(--bg-surface-elevated);

  --color-primary: var(--text-primary);
  --color-secondary: var(--text-secondary);
  --color-muted: var(--text-muted);

  --color-border-subtle: var(--border-subtle);
  --color-border-strong: var(--border-strong);

  --color-accent: var(--accent-primary);
  --color-accent-hover: var(--accent-primary-hover);
  --color-accent-soft: var(--accent-soft);
  --color-on-accent: var(--text-on-accent);

  --color-income: var(--semantic-income);
  --color-income-soft: var(--semantic-income-soft);
  --color-expense: var(--semantic-expense);
  --color-expense-soft: var(--semantic-expense-soft);
  --color-transfer: var(--semantic-transfer);
  --color-transfer-soft: var(--semantic-transfer-soft);
  --color-streak: var(--semantic-streak);
  --color-streak-soft: var(--semantic-streak-soft);
}

/* ==========================================================================
   BASE STYLES & SOFT NEO-BRUTALISM UTILITIES
   ========================================================================== */
@layer base {
  html {
    font-family: var(--font-sans);
    background-color: var(--bg-canvas);
    color: var(--text-primary);
    -webkit-font-smoothing: antialiased;
  }

  body {
    margin: 0;
    min-height: 100dvh;
    background-color: var(--bg-canvas);
    color: var(--text-primary);
  }
}

@layer utilities {
  /* Wajib untuk semua nominal uang, persentase, & tanggal kalender */
  .font-numeric {
    font-variant-numeric: tabular-nums;
    font-feature-settings: "tnum" 1;
  }

  /* Kartu utama dengan DNA Soft Neo-Brutalism (Halus & Seimbang - 1A) */
  .neo-card {
    background-color: var(--bg-surface);
    border: 1.5px solid var(--border-strong);
    box-shadow: var(--shadow-neo);
    border-radius: 1rem; /* 16px */
  }

  /* Kartu sekunder (lebih kalem agar mobile tidak terasa ramai) */
  .neo-card-subtle {
    background-color: var(--bg-surface);
    border: 1px solid var(--border-subtle);
    border-radius: 1rem; /* 16px */
  }

  /* Efek tekan taktil khas Neo-Brutalism */
  .neo-interactive {
    border: 1.5px solid var(--border-strong);
    box-shadow: var(--shadow-neo);
    transition: transform 120ms cubic-bezier(0.2, 0, 0, 1),
                box-shadow 120ms cubic-bezier(0.2, 0, 0, 1),
                background-color 150ms ease;
  }

  .neo-interactive:hover:not(:disabled) {
    transform: translate(-1px, -1px);
    box-shadow: var(--shadow-neo-hover);
  }

  .neo-interactive:active:not(:disabled) {
    transform: translate(2px, 2px);
    box-shadow: 0px 0px 0px transparent;
  }
}
```

---

## 3. Tipografi, Spacing, Radius & Elevation

### A. Pasangan Font (Clean Fintech Modern — 2A)
- **Primary Font (`--font-sans`):** `Plus Jakarta Sans` — digunakan untuk seluruh Heading, label UI, navigasi, dan teks body. Bentuk geometrisnya rapi, modern, dan sangat terbaca di layar mobile.
- **Accent Monospace (`--font-mono`):** `JetBrains Mono` — digunakan secara selektif untuk **badge kode mata uang (`IDR`, `USD`)**, **angka saldo hero besar**, atau **tag kurs** agar memberi nuansa finansial presisi.
- **Aturan Wajib Angka:** Setiap elemen yang menampilkan angka uang, persentase, XP, atau tanggal kalender **wajib** memakai kelas `.font-numeric` (`tabular-nums`).

| Skala | Kelas Tailwind | Ukuran & Line Height | Weight | Penggunaan |
| :--- | :--- | :--- | :--- | :--- |
| **Hero Balance** | `text-2xl sm:text-3xl font-bold font-numeric tracking-tight` | `24px–30px` | `700` | Nominal saldo utama `IDR` / `USD` di Home. |
| **Page Title** | `text-xl sm:text-2xl font-bold tracking-tight` | `20px–24px` | `700` | Judul halaman (`Ringkasan`, `Transaksi`, `Analitik`). |
| **Widget Title** | `text-base font-bold` | `16px` | `700` | Judul masing-masing 6 widget Home & judul Modal. |
| **Body / Item** | `text-sm font-medium` | `14px` | `500–600` | Nama transaksi, nama dompet, label form. |
| **Caption / Meta** | `text-xs font-medium text-muted` | `12px` | `500` | Tanggal transaksi, catatan kecil, subtitle widget. |
| **Micro / Badge** | `text-[11px] font-semibold uppercase tracking-wider` | `11px` | `600` | Kode mata uang (`IDR`/`USD`), label section sidebar. |

### B. Border Width, Radius, Spacing & Elevation (Varian 1A)
- **Border Width:**
  - `1.5px solid var(--border-strong)` -> Kartu utama/hero, tombol utama/sekunder, *switch*, *pill tabs* aktif, input saat *focus*, modal, dan *drawer*.
  - `1px solid var(--border-subtle)` -> Kartu sekunder/list container, garis pemisah antar transaksi, dan *mini wallet card* pasif.
- **Border Radius:**
  - `rounded-2xl` (`16px`) -> Kartu widget, modal, dan kontainer bento.
  - `rounded-xl` (`12px`) -> Input, select, *mini wallet card*, tombol kotak, dan `CategoryIcon` container.
  - `rounded-full` (`9999px`) -> *Pill tabs* (filter `IDR`/`USD`/`Gabungan`), `Badge`, `Switch`, tombol Login Google, dan FAB `+` mobile.
- **Spacing Bento Grid:**
  - Gap antar widget: `gap-4` (`16px`) di mobile, `md:gap-5` (`20px`) di desktop.
  - Padding dalam kartu: `p-4` (`16px`) di mobile, `sm:p-5` (`20px`) di desktop.

---

## 4. Spesifikasi 9 Komponen Primitif (`src/components/ui/`)

Seluruh komponen di `src/components/ui/` bersifat **stateless / presentational** dan dilarang mengimpor Supabase atau `localStorage`.

| Komponen | Varian & Gaya Dasar | State (`hover`, `active`, `focus`, `disabled`) |
| :--- | :--- | :--- |
| **`Button`** | • `primary`: `bg-accent text-on-accent neo-interactive rounded-xl font-semibold`<br>• `secondary`: `bg-surface text-primary neo-interactive rounded-xl font-semibold`<br>• `ghost`: `bg-transparent text-secondary hover:bg-surface-elevated rounded-xl` (tanpa border/shadow)<br>• `danger`: `bg-expense text-white neo-interactive rounded-xl font-semibold`<br>• Ukuran: `sm` (`h-9 px-3 text-xs`), `md` (`h-10 px-4 text-sm`), `lg` (`h-12 px-5 text-base`). | • **Hover:** Geser `(-1px, -1px)` + shadow `3px`.<br>• **Active:** Geser `(2px, 2px)` + shadow hilang (*neo-press*).<br>• **Focus:** `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`.<br>• **Disabled:** `opacity-50 cursor-not-allowed shadow-none`. |
| **`Card`** | • `default` (`.neo-card`): `bg-surface border-[1.5px] border-border-strong shadow-[var(--shadow-neo)] rounded-2xl`<br>• `subtle` (`.neo-card-subtle`): `bg-surface border border-border-subtle rounded-2xl`<br>• `accent`: `bg-accent text-on-accent border-[1.5px] border-border-strong shadow-[var(--shadow-neo)] rounded-2xl` (khusus Hero Balance). | • Jika prop `interactive={true}`: tambahkan `.neo-interactive cursor-pointer`.<br>• Header kartu: `flex items-center justify-between mb-3`. |
| **`Modal`** | • Backdrop: `bg-black/45 dark:bg-black/65 backdrop-blur-[2px]`.<br>• Container: `bg-surface border-[1.5px] border-border-strong shadow-[var(--shadow-neo-hover)] rounded-2xl w-full max-w-md p-5`.<br>• Tombol tutup `X` di kanan atas memakai `Button variant="ghost"`. | • Animasi masuk: `scale-95 opacity-0` -> `scale-100 opacity-100` (`150ms`).<br>• Wajib mendukung tutup dengan tombol `Esc` dan klik backdrop. |
| **`Drawer`** | • Mobile Bottom Sheet (`rounded-t-2xl border-t-[1.5px] border-x-[1.5px] border-border-strong bg-surface p-5 pb-8`).<br>• Sertakan *drag handle pill* di tengah atas (`w-10 h-1.5 rounded-full bg-border-subtle mx-auto mb-4`). | • Slide-up halus (`200ms ease-out`).<br>• Digunakan untuk Menu Mobile (slot ke-5 BottomNav) dan Form Transaksi cepat di mobile. |
| **`Input`** | • `w-full h-11 px-3.5 rounded-xl bg-surface text-primary placeholder:text-muted border-[1.5px] border-border-subtle text-sm`.<br>• Untuk input nominal uang: tambahkan `.font-numeric font-semibold text-base` + prefix `Rp` / `$` di kiri. | • **Focus:** `border-border-strong shadow-[var(--shadow-neo)] outline-none`.<br>• **Error:** `border-expense text-expense` + pesan error `text-xs text-expense mt-1`.<br>• **Disabled:** `bg-surface-elevated opacity-60`. |
| **`Select`** | • Identik dengan `Input` (`h-11 px-3.5 rounded-xl border-[1.5px] border-border-subtle bg-surface text-primary text-sm`) dengan ikon `ChevronDown` dari `lucide-react` di kanan. | • **Focus:** `border-border-strong shadow-[var(--shadow-neo)]`.<br>• **Disabled:** `bg-surface-elevated opacity-60`. |
| **`Badge`** | • Bentuk pill (`rounded-full px-2.5 py-0.5 text-xs font-semibold inline-flex items-center gap-1`).<br>• Varian: `neutral` (`bg-surface-elevated text-secondary border border-border-subtle`), `income` (`bg-income-soft text-income`), `expense` (`bg-expense-soft text-expense`), `transfer` (`bg-transfer-soft text-transfer`), `streak` (`bg-streak-soft text-streak border border-streak/40`). | • Statis (non-interaktif) kecuali dipakai sebagai filter tag. |
| **`Switch`** | • DNA Neo-Brutalist taktil: Track `w-11 h-6 rounded-full border-[1.5px] border-border-strong p-0.5 transition-colors`.<br>• Thumb: `w-4 h-4 rounded-full bg-surface border-[1.5px] border-border-strong transition-transform`. | • **Off:** Track `bg-surface-elevated`, thumb di kiri.<br>• **On:** Track `bg-accent`, thumb bergeser ke kanan (`translate-x-5`).<br>• **Focus:** `focus-visible:ring-2 focus-visible:ring-accent`. |
| **`CategoryIcon`** | • Menerima `iconName: string`, `color: string`, `size?: 'sm' \| 'md' \| 'lg'`.<br>• Wadah `rounded-xl flex items-center justify-center shrink-0` dengan latar warna `color` beropasitas lembut (`18%` di Light Mode, `22%` di Dark Mode) dan ikon `lucide-react` berwarna `color` (atau `border border-current/20` agar tetap tajam). | • Fallback wajib: jika `iconName` tidak ditemukan di peta `lucide-react`, tampilkan ikon `Tag` agar tidak pernah crash. |

---

## 5. Blueprint Visual Layar & Widget Utama Narauang

### A. Halaman Login (`/login`) — *Terinspirasi Invezo*
- **Layout:** Kartu terpusat (`max-w-sm w-full`) di atas `--bg-canvas` dengan padding lega.
- **Header:** Logo/ikon daun/dompet Narauang dalam kotak `neo-card` kecil berwarna `bg-accent`, diikuti judul **"Narauang"** (`text-2xl font-extrabold`) dan 1 kalimat nilai utama (*"Catat keuangan harian tanpa ribet, dukung IDR & USD."*).
- **Hierarki 2 Tombol Utama:**
  1. **Masuk dengan Google (Primary):** Tombol `rounded-full h-12 w-full bg-surface text-primary neo-interactive font-semibold flex items-center justify-center gap-3` dengan ikon Google berwarna asli (persis gaya bersih Invezo dengan border tegas).
  2. **Divider tipis:** Garis `border-border-subtle` dengan teks `"atau"` (`text-xs text-muted`).
  3. **Coba Mode Demo (Secondary Accent):** Tombol `rounded-full h-12 w-full bg-accent text-on-accent neo-interactive font-semibold` + keterangan kecil di bawahnya (`text-xs text-muted text-center`: *"Data contoh tersimpan lokal di browser, bisa direset kapan saja."*).

### B. AppShell Responsif (`Sidebar`, `BottomNav`, `DemoBanner`)
- **`DemoBanner`:** Pita tipis di bagian paling atas konten (`bg-streak-soft border-b border-border-subtle text-primary text-xs py-2 px-4 flex items-center justify-between`). Berisi teks singkat *"Mode Demo Aktif — Data tersimpan lokal"* dan tautan kecil *"Masuk Google"* atau *"Reset"*.
- **Desktop Sidebar (`>= 768px`, lebar `w-64`):**
  - Latar `bg-surface border-r border-border-subtle`.
  - Atas: Brand **Narauang** + tombol CTA penuh **`+ Catat Transaksi`** (`Button variant="primary" w-full`).
  - Menu navigasi: Item aktif memakai `bg-accent-soft text-accent font-semibold border-[1.5px] border-border-strong shadow-[var(--shadow-neo)] rounded-xl`; item pasif `text-secondary hover:bg-surface-elevated rounded-xl`.
- **Mobile Bottom Navigation Bar (`< 768px`, tinggi `h-16`):**
  - Fixed di bawah (`bg-surface border-t-[1.5px] border-border-strong px-2`).
  - 5 Slot sejajar: `Home`, `Transaksi`, **Tombol Tengah `+`**, `Analitik`, `Menu`.
  - **Tombol Tengah `+`:** Bulat menonjol (`w-12 h-12 -mt-5 rounded-full bg-accent text-on-accent neo-interactive flex items-center justify-center`) agar sangat mudah dijangkau ibu jari.

### C. 6 Widget Modular di Home (`/`)
Di Desktop (`>= 768px`), widget disusun dalam **Bento Grid 12 kolom** (`grid-cols-1 md:grid-cols-12 gap-5`, misalnya Balance 7 kolom + Streak 5 kolom, Calendar 7 kolom + Recent Transactions 5 kolom, IncomeExpense 7 kolom + Donut 5 kolom). Di Mobile, tampil vertikal 1 kolom (`gap-4`).

1. **`BalanceSummaryWidget` (Ala Finora + Finexy):**
   - Menggunakan `Card variant="accent"` untuk blok saldo utama di bagian atas: menampilkan **Total Saldo IDR** dan **Total Saldo USD** secara terpisah dengan `.font-numeric`, plus toggle kecil (`Switch` / pill) untuk menampilkan **"Estimasi Gabungan (IDR)"** berdasarkan kurs manual.
   - Di bawahnya (dalam area `bg-surface` atau strip horizontal *scrollable*): **Mini Wallet Cards** (`bg-surface-elevated border border-border-subtle rounded-xl p-3 min-w-[140px]`) yang memisahkan tiap dompet beserta badge `IDR`/`USD` (`font-mono`).
2. **`CashflowCalendarWidget`:**
   - Header: Nama bulan/minggu + tombol navigasi `<` `>` + tombol **"Lihat Sebulan"** (khusus mobile untuk ekspansi/pindah ke `/calendar`).
   - **Mobile:** Baris 7 hari ringkas (`Sen–Min`). **Desktop:** Grid kalender 1 bulan penuh (7 kolom).
   - Tiap sel tanggal (`.font-numeric`): tanggal hari ini diberi border `border-accent`; tanggal dengan aktivitas menampilkan titik indikator kecil di bawah angka (`bg-income` untuk masuk, `bg-expense` untuk keluar, dan titik/ikon kecil `bg-streak` jika hari itu ditandai *No-Spend Day*).
3. **`IncomeExpenseWidget`:**
   - Dilengkapi **`AnalyticsFilterBar`** di atas grafik berupa *segmented pill tabs* (`bg-surface-elevated p-1 rounded-full border border-border-subtle`): pilihan `IDR` | `USD` | `Gabungan` (tab aktif memakai `bg-surface border-[1.5px] border-border-strong shadow-[var(--shadow-neo)] rounded-full font-semibold`) + dropdown `Select` kecil untuk filter Dompet.
   - Grafik `recharts` (`<BarChart>`): batang bersudut atas membulat (`radius={[6, 6, 0, 0]}`), warna `fill="var(--semantic-income)"` dan `fill="var(--semantic-expense)"`, grid horizontal putus-putus memakai `stroke="var(--border-subtle)"`.
4. **`CategoryDonutWidget`:**
   - Grafik `recharts` (`<PieChart>` dengan `innerRadius="62%"` `outerRadius="85%"` `paddingAngle={3}`). Total pengeluaran tampil di tengah donut (`.font-numeric font-bold`).
   - Legenda di samping (desktop) atau di bawah (mobile) menampilkan titik warna kategori induk, nama kategori, dan persentase rata kanan (`.font-numeric`).
5. **`GamificationStreakWidget` (Ala MindfulMe):**
   - Tampilan dewasa & rapi: Ikon api (`Flame`) dalam wadah `bg-streak-soft text-streak rounded-xl`, angka **Streak Hari** besar (`.font-numeric`), dan `Badge` Level di kanan atas.
   - **XP Progress Bar:** Track `h-2.5 rounded-full bg-surface-elevated border border-border-strong overflow-hidden`, fill `bg-accent`.
   - **Tombol *No-Spend Day*:** Tombol taktil penuh (`Button variant="secondary"` atau `bg-streak-soft text-primary neo-interactive`) dengan ikon `Sparkles` / `ShieldCheck`. Saat sudah diklaim hari ini, berubah menjadi state tercentang tenang (`bg-accent-soft text-accent border-accent`).
6. **`RecentTransactionsWidget`:**
   - Daftar maksimal 5 transaksi terbaru dipisahkan `divide-y divide-border-subtle`.
   - Tiap baris: kiri `CategoryIcon` (`size="md"`) + Nama Kategori & nama dompet/waktu (`text-xs text-muted`); kanan nominal rata kanan (`.font-numeric font-bold`) dengan warna `text-income` (`+`), `text-expense` (`-`), atau `text-transfer` (`⇄`).

### D. Modal Atur Home (`CustomizeHomeModal`)
- Daftar 6 widget dalam kontainer `space-y-2.5`.
- Tiap baris berupa kartu kecil (`bg-surface-elevated border border-border-subtle rounded-xl p-3 flex items-center justify-between`):
  - Kiri: Nama widget.
  - Kanan: Tombol panah atas/bawah (`↑` / `↓`, ukuran `w-8 h-8 rounded-lg border border-border-subtle bg-surface hover:border-border-strong`) + komponen `Switch` untuk tampil/sembunyi.

---

## 6. Aturan Micro-Interaction, Empty State & Loading Skeleton

### A. Micro-Interaction
- **Neo-Press Feedback:** Setiap tombol utama, *pill tab*, dan tombol *No-Spend Day* wajib memiliki transisi tekan `120ms` (`.neo-interactive:active` menggeser elemen `2px` ke kanan-bawah hingga bayangan menyatu).
- **Toast Notifikasi (Badge Terbuka & Aksi Sukses):**
  - Muncul di kanan atas (Desktop) atau atas tengah (Mobile) selama `3.5 detik`.
  - Gaya: `bg-surface border-[1.5px] border-border-strong shadow-[var(--shadow-neo-hover)] rounded-xl px-4 py-3 flex items-center gap-3`.
  - Khusus **Badge Baru Terbuka**: tambahkan aksen ikon piala (`Trophy`) berlatar `bg-streak-soft text-streak`.

### B. Empty State yang Ramah
- Dilarang menampilkan layar kosong atau teks polos *"Tidak ada data"*.
- Format standar: Ikon `lucide-react` relevan (`w-10 h-10 text-muted`) di dalam kotak `bg-surface-elevated border border-border-subtle rounded-2xl p-3`, diikuti judul singkat (*"Belum ada transaksi bulan ini"*), 1 baris keterangan, dan 1 tombol CTA langsung (**`+ Catat Transaksi`**).

### C. Loading Skeleton
- Gunakan blok beranimasi `animate-pulse bg-surface-elevated rounded-xl` dengan struktur yang meniru dimensi kartu asli (agar tidak terjadi *layout shift* saat data Supabase dimuat).