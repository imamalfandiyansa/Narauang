import { useState, type ReactNode } from 'react';
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';
import {
  ArrowLeftRight,
  CalendarDays,
  CheckCircle2,
  LayoutDashboard,
  LogOut,
  Monitor,
  Moon,
  PieChart,
  Sparkles,
  Sun,
  Tags,
  Trophy,
  Wallet,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  CategoryIcon,
  Switch,
} from '../components/ui';
import { useAuth } from '../features/auth/AuthContext';
import { LoginPage } from '../features/auth/LoginPage';
import {
  DEFAULT_USD_TO_IDR_RATE,
  formatExchangeRate,
  formatIDR,
  formatUSD,
} from '../lib/currency';
import { formatDisplayDate, getTodayDateString } from '../lib/date';
import type { ThemeMode } from '../types';
import { AppShell } from './layout/AppShell';
import { useTheme } from './ThemeProvider';

function AuthLoadingScreen() {
  return (
    <div className="min-h-dvh bg-canvas flex items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-4">
        <div className="h-12 w-12 rounded-2xl bg-surface-elevated animate-pulse mx-auto" />
        <div className="h-4 w-36 rounded-xl bg-surface-elevated animate-pulse mx-auto" />
        <div className="h-28 rounded-2xl bg-surface-elevated animate-pulse" />
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function HomePlaceholderPage() {
  const { user, mode } = useAuth();
  const [showCombinedPreview, setShowCombinedPreview] = useState(false);

  const sampleIdr = 12_450_000;
  const sampleUsd = 350.0;
  const combinedIdr = sampleIdr + sampleUsd * DEFAULT_USD_TO_IDR_RATE;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
            Halo, {user?.displayName ?? 'Pengguna'}
          </h1>
          <p className="text-xs sm:text-sm text-secondary mt-0.5">
            {formatDisplayDate(getTodayDateString())} · Pondasi Fase 1 aktif (
            {mode === 'demo' ? 'Mode Demo' : 'Akun Google'})
          </p>
        </div>

        <Badge variant="accent">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Fase 1 Siap
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-5">
        <Card variant="accent" className="md:col-span-7">
          <CardHeader>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider opacity-85">
                Pratinjau Hero Balance (Dual-Currency)
              </p>
              <p className="text-2xl sm:text-3xl font-bold font-numeric tracking-tight mt-1">
                {showCombinedPreview
                  ? formatIDR(combinedIdr)
                  : formatIDR(sampleIdr)}
              </p>
            </div>
            <Badge
              variant="neutral"
              mono
              className="bg-surface/90 text-primary border-border-strong"
            >
              {showCombinedPreview ? 'GABUNGAN' : 'IDR + USD'}
            </Badge>
          </CardHeader>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-current/15">
            <div>
              <p className="text-xs opacity-80">Dompet USD (Contoh)</p>
              <p className="text-lg font-bold font-numeric">
                {formatUSD(sampleUsd)}
              </p>
            </div>

            <div className="flex items-center gap-2 bg-surface/90 text-primary px-3 py-1.5 rounded-xl border border-border-strong">
              <span className="text-xs font-semibold">Gabung ke IDR</span>
              <Switch
                checked={showCombinedPreview}
                onCheckedChange={setShowCombinedPreview}
              />
            </div>
          </div>

          <p className="text-[11px] font-mono opacity-80 mt-3">
            Kurs acuan contoh: {formatExchangeRate(DEFAULT_USD_TO_IDR_RATE)}
          </p>
        </Card>

        <Card variant="default" className="md:col-span-5 flex flex-col justify-between">
          <div>
            <CardHeader>
              <CardTitle>Status Pondasi UI</CardTitle>
              <Badge variant="streak">
                <Sparkles className="h-3 w-3" />
                Soft Neo-Brutalism
              </Badge>
            </CardHeader>
            <p className="text-sm text-secondary leading-relaxed">
              Seluruh 6 widget modular Home (Saldo, Kalender, Grafik Arus Kas,
              Donut Kategori, Streak, dan Transaksi Terbaru) akan dihubungkan ke
              Repository pada Fase 2–4.
            </p>
          </div>

          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-border-subtle">
            <CategoryIcon iconName="utensils" color="#F97316" size="sm" />
            <CategoryIcon iconName="car" color="#0EA5E9" size="sm" />
            <CategoryIcon iconName="piggy-bank" color="#14B8A6" size="sm" />
            <CategoryIcon iconName="banknote" color="#22C55E" size="sm" />
            <span className="text-xs font-medium text-muted ml-auto">
              Ikon kategori siap
            </span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          {
            to: '/wallets',
            title: 'Dompet Dual-Currency',
            phase: 'Fase 2',
            icon: 'wallet',
            color: '#0E7C52',
            desc: 'Kelola dompet IDR & USD dengan sinkronisasi saldo otomatis.',
          },
          {
            to: '/transactions',
            title: 'Transaksi & Transfer',
            phase: 'Fase 3',
            icon: 'receipt',
            color: '#2563EB',
            desc: 'Catat pemasukan, pengeluaran, dan transfer lintas mata uang.',
          },
          {
            to: '/analytics',
            title: 'Analitik & Gamifikasi',
            phase: 'Fase 4',
            icon: 'flame',
            color: '#D97706',
            desc: 'Grafik terfilter, Donut kategori, Streak, XP, dan 8 Badge.',
          },
        ].map((item) => (
          <Link key={item.to} to={item.to} className="block group">
            <Card variant="subtle" interactive className="h-full">
              <div className="flex items-center justify-between gap-2 mb-3">
                <CategoryIcon
                  iconName={item.icon}
                  color={item.color}
                  size="md"
                />
                <Badge variant="neutral">{item.phase}</Badge>
              </div>
              <CardTitle className="group-hover:text-accent transition-colors">
                {item.title}
              </CardTitle>
              <CardDescription className="mt-1 leading-relaxed">
                {item.desc}
              </CardDescription>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

interface PlaceholderPageProps {
  title: string;
  description: string;
  phaseLabel: string;
  icon: ReactNode;
}

function FeaturePlaceholderPage({
  title,
  description,
  phaseLabel,
  icon,
}: PlaceholderPageProps) {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
          {title}
        </h1>
        <Badge variant="neutral">{phaseLabel}</Badge>
      </div>

      <Card variant="default" className="max-w-xl">
        <div className="flex flex-col items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-border-subtle flex items-center justify-center text-accent">
            {icon}
          </div>

          <div>
            <h2 className="text-base font-bold text-primary">
              Halaman {title} sedang disiapkan
            </h2>
            <p className="text-sm text-secondary mt-1 leading-relaxed">
              {description}
            </p>
          </div>

          <Link to="/">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<LayoutDashboard className="h-4 w-4" />}
            >
              Kembali ke Home
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

function SettingsPlaceholderPage() {
  const { user, mode, signOut } = useAuth();
  const { theme, setTheme } = useTheme();

  const themeChoices: { value: ThemeMode; label: string; icon: typeof Sun }[] =
    [
      { value: 'light', label: 'Light (Warm Sage)', icon: Sun },
      { value: 'dark', label: 'Dark (Deep Forest)', icon: Moon },
      { value: 'system', label: 'Ikuti Sistem', icon: Monitor },
    ];

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
            Pengaturan
          </h1>
          <p className="text-xs sm:text-sm text-secondary mt-0.5">
            Atur tema tampilan dan sesi akun Anda.
          </p>
        </div>
        <Badge variant="neutral">Fase 1 &amp; 5</Badge>
      </div>

      <Card variant="default">
        <CardHeader>
          <div>
            <CardTitle>Tema Tampilan</CardTitle>
            <CardDescription className="mt-0.5">
              Perubahan langsung diterapkan ke seluruh antarmuka.
            </CardDescription>
          </div>
        </CardHeader>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {themeChoices.map((choice) => {
            const Icon = choice.icon;
            const active = theme === choice.value;
            return (
              <button
                key={choice.value}
                type="button"
                onClick={() => setTheme(choice.value)}
                className={[
                  'flex items-center justify-center gap-2 h-11 px-3 rounded-xl text-sm font-semibold transition-all cursor-pointer',
                  active
                    ? 'bg-accent-soft text-accent border-[1.5px] border-border-strong shadow-[var(--shadow-neo)]'
                    : 'bg-surface-elevated text-secondary border border-border-subtle hover:text-primary',
                ].join(' ')}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{choice.label}</span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card variant="subtle">
        <CardHeader>
          <div>
            <CardTitle>Akun &amp; Sesi</CardTitle>
            <CardDescription className="mt-0.5">
              {user?.displayName} · {user?.email}
            </CardDescription>
          </div>
          <Badge variant={mode === 'demo' ? 'streak' : 'accent'}>
            {mode === 'demo' ? 'Mode Demo' : 'Google OAuth'}
          </Badge>
        </CardHeader>

        <p className="text-xs text-muted mb-4 leading-relaxed">
          Pengaturan kurs manual USD→IDR dan tombol Reset Data Demo akan
          diaktifkan setelah Repository Layer tersedia di Fase 2 &amp; Fase 5.
        </p>

        <Button
          variant="danger"
          size="md"
          leftIcon={<LogOut className="h-4 w-4" />}
          onClick={() => void signOut()}
        >
          Keluar dari Akun
        </Button>
      </Card>
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />

        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<HomePlaceholderPage />} />
          <Route
            path="/transactions"
            element={
              <FeaturePlaceholderPage
                title="Transaksi"
                phaseLabel="Target: Fase 3"
                icon={<ArrowLeftRight className="h-6 w-6" />}
                description="Daftar transaksi lengkap dengan pencarian, filter dompet/tipe/tanggal, serta edit & hapus transaksi termasuk transfer lintas mata uang."
              />
            }
          />
          <Route
            path="/calendar"
            element={
              <FeaturePlaceholderPage
                title="Kalender Arus Kas"
                phaseLabel="Target: Fase 3"
                icon={<CalendarDays className="h-6 w-6" />}
                description="Kalender arus kas 1 bulan penuh untuk melihat pemasukan, pengeluaran, penanda No-Spend Day, dan rincian transaksi per tanggal."
              />
            }
          />
          <Route
            path="/analytics"
            element={
              <FeaturePlaceholderPage
                title="Analitik"
                phaseLabel="Target: Fase 4"
                icon={<PieChart className="h-6 w-6" />}
                description="Grafik Pemasukan vs Pengeluaran mingguan/bulanan dan Donut pengeluaran per Kategori Induk dengan filter cepat IDR, USD, atau Gabungan."
              />
            }
          />
          <Route
            path="/wallets"
            element={
              <FeaturePlaceholderPage
                title="Dompet"
                phaseLabel="Target: Fase 2"
                icon={<Wallet className="h-6 w-6" />}
                description="Kelola dompet IDR dan USD, saldo awal, pengarsipan dompet, dan aksi transfer antar dompet."
              />
            }
          />
          <Route
            path="/categories"
            element={
              <FeaturePlaceholderPage
                title="Kategori"
                phaseLabel="Target: Fase 2 & 4"
                icon={<Tags className="h-6 w-6" />}
                description="Kelola Kategori Induk & Sub-Kategori (2 tingkat) beserta ikon, warna, dan panel rincian pengeluaran per sub-kategori."
              />
            }
          />
          <Route
            path="/achievements"
            element={
              <FeaturePlaceholderPage
                title="Pencapaian"
                phaseLabel="Target: Fase 4"
                icon={<Trophy className="h-6 w-6" />}
                description="Pantau Streak harian, tombol No-Spend Day, progres XP & Level, serta galeri 8 Badge bawaan."
              />
            }
          />
          <Route path="/settings" element={<SettingsPlaceholderPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
