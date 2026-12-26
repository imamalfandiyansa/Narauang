import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRightLeft,
  BookOpen,
  Globe,
  LogOut,
  Monitor,
  Moon,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import { useTheme } from '../../app/ThemeProvider';
import { useToast } from '../../app/ToastProvider';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  CurrencyInput,
  Input,
  Modal,
} from '../../components/ui';
import {
  DEFAULT_USD_TO_IDR_RATE,
  formatExchangeRate,
  formatIDR,
} from '../../lib/currency';
import { emitDataChanged } from '../../lib/dataEvents';
import {
  fetchLiveUsdToIdrRate,
  getExchangeRateSourceLabel,
  type LiveExchangeRateResult,
} from '../../lib/exchangeRate';
import { clearPageCache } from '../../lib/pageCache';
import { useRepository } from '../../repositories/RepositoryContext';
import type { ThemeMode, UserPreferences } from '../../types';
import { useAuth } from '../auth/AuthContext';
import { OnboardingTourModal } from '../home/OnboardingTourModal';

const THEME_CHOICES: {
  value: ThemeMode;
  label: string;
  sublabel: string;
  icon: typeof Sun;
}[] = [
  {
    value: 'light',
    label: 'Light',
    sublabel: 'Warm Sage',
    icon: Sun,
  },
  {
    value: 'dark',
    label: 'Dark',
    sublabel: 'Charcoal Emerald',
    icon: Moon,
  },
  {
    value: 'system',
    label: 'Sistem',
    sublabel: 'Otomatis OS',
    icon: Monitor,
  },
];

const QUICK_RATE_PRESETS = [15500, 16000, 16500, 17000] as const;

export function SettingsPage() {
  const repository = useRepository();
  const navigate = useNavigate();
  const { user, mode, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [rateValue, setRateValue] = useState<number | null>(
    DEFAULT_USD_TO_IDR_RATE,
  );
  const [liveRateMeta, setLiveRateMeta] =
    useState<LiveExchangeRateResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingTheme, setIsSavingTheme] = useState(false);
  const [isSavingRate, setIsSavingRate] = useState(false);
  const [isFetchingLiveRate, setIsFetchingLiveRate] = useState(false);
  const [rateError, setRateError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Modal Reset Data Contoh Mode Demo
  const [isResetDemoModalOpen, setIsResetDemoModalOpen] = useState(false);
  const [isResettingDemo, setIsResettingDemo] = useState(false);

  // Modal Zona Bahaya: Reset Semua Data Akun (2-langkah ketik "RESET")
  const [isResetAccountModalOpen, setIsResetAccountModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [isResettingAccount, setIsResettingAccount] = useState(false);

  // Modal Panduan Pemula (Onboarding 4 langkah)
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);

  const loadPreferences = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const prefs = await repository.preferences.get();
      setPreferences(prefs);
      setRateValue(prefs.usd_to_idr_rate || DEFAULT_USD_TO_IDR_RATE);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Gagal memuat pengaturan akun.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [repository]);

  useEffect(() => {
    void loadPreferences();
  }, [loadPreferences]);

  const handleSelectTheme = async (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    setIsSavingTheme(true);
    try {
      const updated = await repository.preferences.update({ theme: nextTheme });
      setPreferences(updated);
      emitDataChanged('preferences');
      const label =
        nextTheme === 'light'
          ? 'Light (Warm Sage)'
          : nextTheme === 'dark'
            ? 'Dark (Charcoal Emerald)'
            : 'Ikuti Sistem';
      showToast({
        title: 'Tema tersimpan',
        description: `Tampilan diubah ke ${label}.`,
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Gagal menyimpan tema',
        description:
          err instanceof Error ? err.message : 'Coba lagi beberapa saat.',
        variant: 'error',
      });
    } finally {
      setIsSavingTheme(false);
    }
  };

  const handleSaveRate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRateError(null);

    if (rateValue === null || !Number.isFinite(rateValue) || rateValue <= 0) {
      setRateError('Masukkan angka kurs USD → IDR yang lebih besar dari 0.');
      return;
    }

    setIsSavingRate(true);
    try {
      const updated = await repository.preferences.update({
        usd_to_idr_rate: rateValue,
      });
      setPreferences(updated);
      setRateValue(updated.usd_to_idr_rate);
      emitDataChanged('preferences');
      showToast({
        title: 'Kurs USD → IDR diperbarui',
        description: `${formatExchangeRate(updated.usd_to_idr_rate)} langsung diterapkan ke Home & Analitik.`,
        variant: 'success',
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal menyimpan kurs manual.';
      setRateError(msg);
      showToast({
        title: 'Gagal menyimpan kurs',
        description: msg,
        variant: 'error',
      });
    } finally {
      setIsSavingRate(false);
    }
  };

  const handleFetchAndApplyLiveRate = async () => {
    setRateError(null);
    setIsFetchingLiveRate(true);
    try {
      const fallback =
        preferences?.usd_to_idr_rate || rateValue || DEFAULT_USD_TO_IDR_RATE;
      const result = await fetchLiveUsdToIdrRate({
        fallbackRate: fallback,
        forceRefresh: true,
      });
      setLiveRateMeta(result);

      if (result.source === 'fallback') {
        showToast({
          title: 'Gagal mengambil kurs live',
          description:
            'Koneksi ke server kurs sedang tidak tersedia. Kurs tersimpan tetap digunakan.',
          variant: 'error',
        });
        return;
      }

      const updated = await repository.preferences.update({
        usd_to_idr_rate: result.rate,
      });
      setPreferences(updated);
      setRateValue(updated.usd_to_idr_rate);
      emitDataChanged('preferences');

      showToast({
        title: 'Kurs live berhasil diperbarui',
        description: `${formatExchangeRate(updated.usd_to_idr_rate)} (${getExchangeRateSourceLabel(result.source)}).`,
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Gagal mengambil kurs live',
        description:
          err instanceof Error ? err.message : 'Periksa koneksi internet Anda.',
        variant: 'error',
      });
    } finally {
      setIsFetchingLiveRate(false);
    }
  };

  const handleConfirmResetDemo = async () => {
    if (!repository.resetDemoData) return;
    setIsResettingDemo(true);
    try {
      await repository.resetDemoData();
      clearPageCache();
      const freshPrefs = await repository.preferences.get();
      setPreferences(freshPrefs);
      setRateValue(freshPrefs.usd_to_idr_rate);
      setTheme(freshPrefs.theme);
      setIsResetDemoModalOpen(false);
      emitDataChanged('all');
      showToast({
        title: 'Data contoh Demo dimuat ulang',
        description:
          'Dompet, kategori, 25 transaksi contoh, dan progres gamifikasi kembali ke seed awal.',
        variant: 'info',
      });
    } catch (err) {
      showToast({
        title: 'Gagal mereset Data Demo',
        description:
          err instanceof Error ? err.message : 'Terjadi kesalahan lokal.',
        variant: 'error',
      });
    } finally {
      setIsResettingDemo(false);
    }
  };

  const handleOpenResetAccountModal = () => {
    setResetConfirmText('');
    setIsResetAccountModalOpen(true);
  };

  const handleConfirmResetAllAccountData = async () => {
    if (resetConfirmText.trim() !== 'RESET') return;
    setIsResettingAccount(true);
    try {
      await repository.resetAccountData();
      clearPageCache();

      // Muat ulang seluruh state dasar (preferensi, dompet, kategori, transaksi, gamifikasi)
      const [freshPrefs] = await Promise.all([
        repository.preferences.get(),
        repository.wallets.getAll(true),
        repository.categories.getAll(),
        repository.transactions.getList(),
        repository.gamification.getProfile(),
        repository.gamification.getUserBadges(),
      ]);

      setPreferences(freshPrefs);
      setRateValue(freshPrefs.usd_to_idr_rate);
      setTheme(freshPrefs.theme);
      setResetConfirmText('');
      setIsResetAccountModalOpen(false);
      emitDataChanged('all');

      showToast({
        title: 'Semua data akun berhasil direset',
        description:
          'Akun dikembalikan ke 3 dompet default bersaldo 0 dan 10 kategori bawaan.',
        variant: 'success',
      });

      navigate('/', { replace: true });
    } catch (err) {
      showToast({
        title: 'Gagal mereset data akun',
        description:
          err instanceof Error
            ? err.message
            : 'Terjadi kendala saat mereset data. Coba lagi nanti.',
        variant: 'error',
      });
    } finally {
      setIsResettingAccount(false);
    }
  };

  const validPreviewRate =
    rateValue !== null && Number.isFinite(rateValue) && rateValue > 0
      ? rateValue
      : preferences?.usd_to_idr_rate || DEFAULT_USD_TO_IDR_RATE;

  const isRateChanged =
    preferences !== null &&
    rateValue !== null &&
    rateValue !== preferences.usd_to_idr_rate;

  const isResetConfirmationMatched = resetConfirmText.trim() === 'RESET';

  const initials = (user?.displayName ?? 'N')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-5 max-w-2xl">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
            Pengaturan
          </h1>
          <p className="text-xs sm:text-sm text-secondary mt-0.5">
            Atur tema tampilan, kurs USD → IDR, dan preferensi akunmu.
          </p>
        </div>

        <Badge variant={mode === 'demo' ? 'streak' : 'accent'}>
          {mode === 'demo' ? 'Mode Demo' : 'Cloud Sync'}
        </Badge>
      </div>

      {loadError && (
        <div
          role="alert"
          className="rounded-xl bg-expense-soft border border-expense/40 px-4 py-3 text-xs sm:text-sm font-medium text-expense flex items-center justify-between gap-3"
        >
          <span>{loadError}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void loadPreferences()}
          >
            Muat Ulang
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <div className="h-40 rounded-2xl bg-surface-elevated animate-pulse" />
          <div className="h-52 rounded-2xl bg-surface-elevated animate-pulse" />
          <div className="h-36 rounded-2xl bg-surface-elevated animate-pulse" />
        </div>
      ) : (
        <>
          {/* 1. Tema Tampilan */}
          <Card variant="default">
            <CardHeader>
              <div>
                <CardTitle>Tema Tampilan</CardTitle>
                <CardDescription className="mt-0.5">
                  Tersimpan ke preferensi akunmu dan aktif di semua halaman.
                </CardDescription>
              </div>
              {isSavingTheme && (
                <Badge variant="neutral" className="text-[11px]">
                  Menyimpan...
                </Badge>
              )}
            </CardHeader>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {THEME_CHOICES.map((choice) => {
                const Icon = choice.icon;
                const active = theme === choice.value;
                return (
                  <button
                    key={choice.value}
                    type="button"
                    disabled={isSavingTheme}
                    onClick={() => void handleSelectTheme(choice.value)}
                    aria-pressed={active}
                    className={[
                      'flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-left transition-all cursor-pointer disabled:opacity-60',
                      active
                        ? 'bg-accent-soft text-accent border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]'
                        : 'bg-surface-elevated text-secondary border border-border-subtle hover:text-primary',
                    ].join(' ')}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <span className="block text-sm font-bold leading-tight">
                        {choice.label}
                      </span>
                      <span className="block text-[11px] opacity-80 truncate mt-0.5">
                        {choice.sublabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* 2. Kurs USD -> IDR (Live + Tetap Bisa Diedit Manual) */}
          <Card variant="analytics">
            <CardHeader>
              <div className="min-w-0">
                <CardTitle>Kurs USD → IDR</CardTitle>
                <CardDescription className="mt-0.5">
                  Ambil kurs live 1-klik atau atur manual untuk Estimasi
                  Gabungan Home, Kalender, dan Analitik.
                </CardDescription>
              </div>
              <Badge variant="transfer" mono className="shrink-0">
                USD/IDR
              </Badge>
            </CardHeader>

            <form
              onSubmit={(e) => void handleSaveRate(e)}
              className="space-y-4"
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5">
                <CurrencyInput
                  label="Nilai Tukar per 1 USD"
                  currency="IDR"
                  value={rateValue}
                  onValueChange={(nextVal) => {
                    setRateValue(nextVal);
                    setRateError(null);
                  }}
                  error={rateError ?? undefined}
                  required
                  containerClassName="flex-1"
                />

                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  className="h-11 shrink-0"
                  isLoading={isFetchingLiveRate}
                  leftIcon={<Globe className="h-4 w-4 text-transfer" />}
                  onClick={() => void handleFetchAndApplyLiveRate()}
                >
                  Ambil Kurs Live
                </Button>
              </div>

              {/* Preset Kurs Cepat */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-muted mr-1">
                  Cepat:
                </span>
                {QUICK_RATE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setRateValue(preset);
                      setRateError(null);
                    }}
                    className={[
                      'px-2.5 py-1 rounded-full text-xs font-numeric font-semibold transition-all cursor-pointer',
                      rateValue === preset
                        ? 'bg-accent-soft text-accent border border-accent'
                        : 'bg-surface-elevated text-secondary border border-border-subtle hover:border-border-strong hover:text-primary',
                    ].join(' ')}
                  >
                    {formatIDR(preset)}
                  </button>
                ))}
              </div>

              {/* Pratinjau Konversi */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-surface-elevated border border-border-subtle text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-secondary">
                  <ArrowRightLeft
                    className="h-3.5 w-3.5 text-transfer"
                    aria-hidden="true"
                  />
                  {formatExchangeRate(validPreviewRate)}
                  {liveRateMeta && liveRateMeta.source !== 'fallback' && (
                    <span className="text-[11px] font-normal text-muted">
                      · {getExchangeRateSourceLabel(liveRateMeta.source)}
                    </span>
                  )}
                </span>
                <span className="font-mono font-numeric text-muted">
                  $100 = {formatIDR(validPreviewRate * 100)}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSavingRate}
                  leftIcon={<Save className="h-4 w-4" />}
                >
                  {isRateChanged ? 'Simpan Perubahan Kurs' : 'Simpan Kurs'}
                </Button>
              </div>
            </form>
          </Card>

          {/* 3. Reset Data Contoh Mode Demo (Khusus mode === 'demo') */}
          {mode === 'demo' && (
            <Card variant="streak">
              <CardHeader>
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles
                      className="h-4 w-4 text-streak"
                      aria-hidden="true"
                    />
                    Data Contoh Mode Demo
                  </CardTitle>
                  <CardDescription className="mt-0.5">
                    Muat ulang 25 transaksi contoh realistis untuk mencoba
                    analitik dan kalender.
                  </CardDescription>
                </div>
                <Badge variant="streak">Lokal</Badge>
              </CardHeader>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-secondary max-w-md leading-relaxed">
                  Mengembalikan 3 dompet awal (IDR &amp; USD), 10 kategori induk
                  beserta sub-kategori, 25 transaksi contoh, dan progres
                  gamifikasi awal.
                </p>

                <Button
                  variant="secondary"
                  size="md"
                  leftIcon={<RotateCcw className="h-4 w-4" />}
                  onClick={() => setIsResetDemoModalOpen(true)}
                >
                  Muat Ulang Data Demo
                </Button>
              </div>
            </Card>
          )}

          {/* 4. Panduan Pemula */}
          <Card variant="subtle" padding="sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-accent-soft text-accent border border-accent/25 flex items-center justify-center shrink-0">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-primary leading-tight">
                    Panduan Pemula Narauang
                  </p>
                  <p className="text-xs text-muted mt-0.5">
                    Buka kembali tur 4 langkah tentang dompet IDR/USD, catat
                    cepat, dan Atur Home.
                  </p>
                </div>
              </div>

              <Button
                variant="secondary"
                size="sm"
                leftIcon={<BookOpen className="h-3.5 w-3.5" />}
                onClick={() => setIsOnboardingOpen(true)}
              >
                Lihat Panduan Pemula
              </Button>
            </div>
          </Card>

          {/* 5. Info Akun & Logout */}
          <Card variant="subtle">
            <CardHeader>
              <div className="flex items-center gap-3 min-w-0">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.displayName}
                    className="w-11 h-11 rounded-xl object-cover border border-border-subtle shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-accent-soft text-accent border border-accent/30 flex items-center justify-center text-sm font-bold shrink-0">
                    {initials}
                  </div>
                )}

                <div className="min-w-0">
                  <CardTitle className="truncate">
                    {user?.displayName ?? 'Pengguna Narauang'}
                  </CardTitle>
                  <CardDescription className="truncate mt-0.5">
                    {user?.email}
                  </CardDescription>
                </div>
              </div>

              <Badge variant={mode === 'demo' ? 'streak' : 'accent'}>
                {mode === 'demo' ? 'Demo' : 'Google'}
              </Badge>
            </CardHeader>

            <div className="pt-2 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted">
                {mode === 'demo'
                  ? 'Keluar dari Mode Demo untuk masuk menggunakan akun Google.'
                  : 'Keluar dari sesi Google pada perangkat ini.'}
              </p>

              <Button
                variant="secondary"
                size="md"
                leftIcon={<LogOut className="h-4 w-4" />}
                onClick={() => void signOut()}
              >
                Keluar dari Akun
              </Button>
            </div>
          </Card>

          {/* 5. Zona Bahaya — Reset Semua Data Akun */}
          <Card variant="danger">
            <CardHeader>
              <div className="min-w-0">
                <CardTitle className="flex items-center gap-2 text-expense">
                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Zona Bahaya
                </CardTitle>
                <CardDescription className="mt-0.5">
                  Tindakan permanen untuk mengosongkan dan mengatur ulang
                  seluruh data keuangan akunmu.
                </CardDescription>
              </div>
              <Badge variant="expense" className="shrink-0">
                Permanen
              </Badge>
            </CardHeader>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-secondary max-w-md leading-relaxed">
                Hapus permanen seluruh transaksi, dompet &amp; kategori kustom,
                riwayat check-in, streak, XP, dan badge, lalu kembalikan ke 3
                dompet awal bersaldo 0 &amp; 10 kategori bawaan tanpa keluar
                dari sesi login.
              </p>

              <Button
                variant="danger"
                size="md"
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={handleOpenResetAccountModal}
              >
                Reset Semua Data Akun
              </Button>
            </div>
          </Card>
        </>
      )}

      {/* Modal Konfirmasi Muat Ulang Data Contoh Demo */}
      <Modal
        isOpen={isResetDemoModalOpen}
        onClose={() => {
          if (!isResettingDemo) setIsResetDemoModalOpen(false);
        }}
        title="Muat Ulang Data Contoh Demo?"
        size="sm"
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-streak-soft border border-streak/40 p-3.5 flex items-start gap-2.5">
            <AlertTriangle
              className="h-4 w-4 text-streak shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-xs leading-relaxed text-secondary">
              Seluruh perubahan dompet, kategori, transaksi, kurs, dan susunan
              widget Home di Mode Demo akan diganti kembali dengan data contoh
              awal (25 transaksi).
            </p>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              disabled={isResettingDemo}
              onClick={() => setIsResetDemoModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              isLoading={isResettingDemo}
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={() => void handleConfirmResetDemo()}
            >
              Ya, Muat Ulang Seed
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Konfirmasi 2-Langkah: Reset Semua Data Akun */}
      <Modal
        isOpen={isResetAccountModalOpen}
        onClose={() => {
          if (!isResettingAccount) setIsResetAccountModalOpen(false);
        }}
        title="Reset Semua Data Akun?"
        description="Tindakan ini tidak dapat dibatalkan."
        size="md"
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-expense-soft border border-expense/40 p-3.5 flex items-start gap-2.5">
            <AlertTriangle
              className="h-4 w-4 text-expense shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="text-xs leading-relaxed text-secondary space-y-1.5">
              <p className="font-bold text-expense">
                Seluruh data keuanganmu akan dihapus permanen:
              </p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>Semua riwayat transaksi pemasukan, pengeluaran &amp; transfer</li>
                <li>Semua dompet kustom &amp; kategori kustom</li>
                <li>Riwayat check-in, streak harian, XP, level, dan badge</li>
              </ul>
              <p>
                Akun akan dikembalikan ke kondisi awal bersih:{' '}
                <span className="font-semibold text-primary">
                  3 dompet default bersaldo 0 + 10 kategori bawaan
                </span>
                . Akun Google &amp; sesi loginmu tetap aktif.
              </p>
            </div>
          </div>

          <Input
            label='Ketik "RESET" untuk mengonfirmasi'
            placeholder="RESET"
            value={resetConfirmText}
            onChange={(e) => setResetConfirmText(e.target.value)}
            autoComplete="off"
            helperText="Tombol hapus baru aktif setelah kata RESET diketik persis (huruf kapital)."
          />

          <div className="pt-2 flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              disabled={isResettingAccount}
              onClick={() => setIsResetAccountModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              variant="danger"
              disabled={!isResetConfirmationMatched}
              isLoading={isResettingAccount}
              leftIcon={<Trash2 className="h-4 w-4" />}
              onClick={() => void handleConfirmResetAllAccountData()}
            >
              Reset Permanen Sekarang
            </Button>
          </div>
        </div>
      </Modal>
      {/* Modal Panduan Pemula (Onboarding 4 Langkah) */}
      <OnboardingTourModal
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
      />
    </div>
  );
}
