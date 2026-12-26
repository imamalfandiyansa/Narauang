import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import {
  Award,
  Camera,
  Flame,
  PieChart,
  Save,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { useToast } from '../../app/ToastProvider';
import {
  Badge,
  Button,
  Card,
  Input,
  PageTransition,
  SPRING_SNAPPY,
} from '../../components/ui';
import { emitDataChanged, subscribeDataChanged } from '../../lib/dataEvents';
import { addDays, formatShortDate, getTodayDateString } from '../../lib/date';
import { getPageCache, setPageCache } from '../../lib/pageCache';
import { useRepository } from '../../repositories/RepositoryContext';
import {
  fetchGamificationOverview,
  markNoSpendDay,
  type GamificationOverview,
} from '../../services/gamificationService';
import { AnalyticsSection } from '../analytics/AnalyticsSection';
import { useAuth } from '../auth/AuthContext';
import { BadgeGrid } from '../gamification/BadgeGrid';
import { StreakCard } from '../gamification/StreakCard';
import { AvatarPickerModal } from './AvatarPickerModal';

type ProfileTab = 'overview' | 'analytics';

export function ProfilePage() {
  const repository = useRepository();
  const {
    user,
    mode,
    googleAvatarUrl,
    hasCustomAvatar,
    updateDisplayName,
    updateAvatar,
  } = useAuth();
  const { showToast, showBadgeToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab: ProfileTab =
    searchParams.get('tab') === 'analytics' ? 'analytics' : 'overview';

  // State Identitas, Avatar & Nickname
  const [nicknameInput, setNicknameInput] = useState(user?.displayName ?? '');
  const [nicknameError, setNicknameError] = useState<string | null>(null);
  const [isSavingNickname, setIsSavingNickname] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);

  // State Gamifikasi / Pencapaian
  const cacheScope = `${repository.mode}:${user?.id ?? 'anon'}`;
  const initialCachedOverview = getPageCache<GamificationOverview>(
    cacheScope,
    'profile:gamification',
  );
  const [overview, setOverview] = useState<GamificationOverview | null>(
    () => initialCachedOverview ?? null,
  );
  const [isLoading, setIsLoading] = useState(!initialCachedOverview);
  const [isMarkingNoSpend, setIsMarkingNoSpend] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const hasLoadedOnceRef = useRef(Boolean(initialCachedOverview));

  useEffect(() => {
    setNicknameInput(user?.displayName ?? '');
  }, [user?.displayName]);

  const loadGamification = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!options?.silent && !hasLoadedOnceRef.current) {
        setIsLoading(true);
      }
      setErrorMessage(null);
      try {
        const data = await fetchGamificationOverview(repository);
        setOverview(data);
        hasLoadedOnceRef.current = true;
        setPageCache<GamificationOverview>(
          cacheScope,
          'profile:gamification',
          data,
        );
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Gagal memuat data pencapaian.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [repository, cacheScope],
  );

  useEffect(() => {
    void loadGamification({ silent: hasLoadedOnceRef.current });
  }, [loadGamification]);

  useEffect(() => {
    return subscribeDataChanged((domain) => {
      if (
        domain === 'gamification' ||
        domain === 'transactions' ||
        domain === 'wallets' ||
        domain === 'preferences' ||
        domain === 'all'
      ) {
        void loadGamification({ silent: true });
      }
    });
  }, [loadGamification]);

  const handleSelectTab = (nextTab: ProfileTab) => {
    if (nextTab === 'analytics') {
      setSearchParams({ tab: 'analytics' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const handleSaveAvatar = async (nextAvatarUrl: string | null) => {
    await updateAvatar(nextAvatarUrl);
    showToast({
      title: 'Foto profil diperbarui',
      description:
        nextAvatarUrl === null && mode === 'supabase'
          ? 'Foto profil dikembalikan ke foto bawaan Google.'
          : 'Foto profil baru langsung diterapkan di seluruh tampilan.',
      variant: 'success',
    });
  };

  const handleSaveNickname = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNicknameError(null);

    const trimmed = nicknameInput.trim();
    if (!trimmed) {
      setNicknameError('Nickname tidak boleh kosong.');
      return;
    }

    setIsSavingNickname(true);
    try {
      await updateDisplayName(trimmed);
      showToast({
        title: 'Nickname diperbarui',
        description: `Halo, ${trimmed}! Sapaan di Home langsung diperbarui.`,
        variant: 'success',
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memperbarui nickname.';
      setNicknameError(msg);
      showToast({
        title: 'Gagal menyimpan nickname',
        description: msg,
        variant: 'error',
      });
    } finally {
      setIsSavingNickname(false);
    }
  };

  const handleMarkNoSpend = async () => {
    setIsMarkingNoSpend(true);
    setErrorMessage(null);
    try {
      const result = await markNoSpendDay(repository);
      if (result.xpAdded > 0) {
        showToast({
          title: 'No-Spend Day tercatat!',
          description: `Streak kini ${result.profile.current_streak} hari (+${result.xpAdded} XP).`,
          variant: 'success',
        });
      } else {
        showToast({
          title: 'No-Spend Day sudah tercatat',
          description: 'Disiplin tanpa pengeluaran hari ini sudah aktif.',
          variant: 'info',
        });
      }

      for (const badge of result.newlyUnlockedBadges) {
        showBadgeToast(badge.name, badge.xp_reward);
      }

      emitDataChanged('gamification');
      await loadGamification();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal mencatat No-Spend Day hari ini.';
      setErrorMessage(msg);
      showToast({
        title: 'Tidak dapat klaim No-Spend Day',
        description: msg,
        variant: 'error',
      });
    } finally {
      setIsMarkingNoSpend(false);
    }
  };

  // Strip aktivitas check-in 7 hari terakhir
  const last7Days = useMemo(() => {
    const today = getTodayDateString();
    const checkinMap = new Map(
      (overview?.checkins ?? []).map((c) => [c.checkin_date, c]),
    );

    const days = [];
    for (let offset = -6; offset <= 0; offset += 1) {
      const date = addDays(today, offset);
      days.push({
        date,
        label: formatShortDate(date),
        isToday: offset === 0,
        checkin: checkinMap.get(date) ?? null,
      });
    }
    return days;
  }, [overview?.checkins]);

  const unlockedCount = overview
    ? overview.badges.filter((b) => b.unlocked).length
    : 0;

  const initials = (user?.displayName ?? 'N')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const isNicknameDirty =
    nicknameInput.trim() !== '' &&
    nicknameInput.trim() !== (user?.displayName ?? '').trim();

  return (
    <div className="space-y-5">
      {/* Header Halaman */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
            Profil
          </h1>
          <p className="text-xs sm:text-sm text-secondary mt-0.5">
            Atur nickname, pantau streak &amp; pencapaian, serta tinjau analitik
            arus kasmu di satu tempat.
          </p>
        </div>

        {overview && (
          <Badge variant="streak" className="font-numeric">
            <Trophy className="h-3.5 w-3.5" />
            {unlockedCount}/{overview.badges.length} Badge
          </Badge>
        )}
      </div>

      {/* Kartu Identitas Pengguna + Ubah Foto Profil & Nickname */}
      <Card variant="default">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setIsAvatarModalOpen(true)}
              aria-label="Ubah foto profil"
              title="Ubah foto profil"
              className="group relative w-16 h-16 rounded-2xl border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)] overflow-visible shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="block w-full h-full rounded-[14px] overflow-hidden bg-accent text-on-accent flex items-center justify-center">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.displayName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-lg font-extrabold">{initials}</span>
                )}
              </span>

              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-[14px] bg-overlay opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-on-hero"
              >
                <Camera className="h-5 w-5" />
              </span>

              <span
                aria-hidden="true"
                className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-surface text-primary border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)] flex items-center justify-center group-hover:bg-accent group-hover:text-on-accent transition-colors"
              >
                <Camera className="h-3.5 w-3.5" />
              </span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-primary truncate">
                  {user?.displayName ?? 'Pengguna Narauang'}
                </h2>
                <Badge variant={mode === 'demo' ? 'streak' : 'accent'}>
                  {mode === 'demo' ? 'Mode Demo' : 'Google OAuth'}
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-muted truncate mt-0.5">
                {mode === 'demo'
                  ? 'Sesi lokal browser (demo@narauang.app)'
                  : user?.email}
              </p>
              <button
                type="button"
                onClick={() => setIsAvatarModalOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline mt-1 cursor-pointer"
              >
                <Camera className="h-3 w-3" aria-hidden="true" />
                Ubah Foto Profil
              </button>
            </div>
          </div>

          <form
            onSubmit={(e) => void handleSaveNickname(e)}
            className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5 w-full md:w-auto md:min-w-[320px]"
          >
            <Input
              label="Ubah Nickname"
              placeholder="Masukkan nama panggilanmu"
              value={nicknameInput}
              onChange={(e) => {
                setNicknameInput(e.target.value);
                setNicknameError(null);
              }}
              error={nicknameError ?? undefined}
              maxLength={40}
              containerClassName="flex-1"
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              className="h-11 shrink-0"
              isLoading={isSavingNickname}
              disabled={!isNicknameDirty}
              leftIcon={<Save className="h-4 w-4" />}
            >
              Simpan
            </Button>
          </form>
        </div>
      </Card>

      {/* 2 Tab Utama: Profil & Pencapaian vs Analitik (Sliding Pill) */}
      <div
        role="tablist"
        aria-label="Bagian halaman profil"
        className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-surface-elevated border border-border-subtle"
      >
        <button
          role="tab"
          type="button"
          aria-selected={activeTab === 'overview'}
          onClick={() => handleSelectTab('overview')}
          className={[
            'relative px-4 py-1.5 rounded-full text-xs sm:text-sm transition-colors inline-flex items-center gap-2 cursor-pointer',
            activeTab === 'overview'
              ? 'text-primary font-semibold'
              : 'text-secondary hover:text-primary font-medium',
          ].join(' ')}
        >
          {activeTab === 'overview' && (
            <motion.span
              layoutId="profile-tab-pill"
              transition={SPRING_SNAPPY}
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-surface border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]"
            />
          )}
          <Trophy className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
          <span className="relative z-10">Profil &amp; Pencapaian</span>
        </button>

        <button
          role="tab"
          type="button"
          aria-selected={activeTab === 'analytics'}
          onClick={() => handleSelectTab('analytics')}
          className={[
            'relative px-4 py-1.5 rounded-full text-xs sm:text-sm transition-colors inline-flex items-center gap-2 cursor-pointer',
            activeTab === 'analytics'
              ? 'text-primary font-semibold'
              : 'text-secondary hover:text-primary font-medium',
          ].join(' ')}
        >
          {activeTab === 'analytics' && (
            <motion.span
              layoutId="profile-tab-pill"
              transition={SPRING_SNAPPY}
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-surface border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]"
            />
          )}
          <PieChart className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
          <span className="relative z-10">Analitik</span>
        </button>
      </div>

      {/* Konten Tab Terpilih */}
      {activeTab === 'analytics' ? (
        <PageTransition key="profile-tab-analytics">
          <AnalyticsSection />
        </PageTransition>
      ) : isLoading || !overview ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 h-60 rounded-2xl bg-surface-elevated animate-pulse" />
            <div className="lg:col-span-7 h-60 rounded-2xl bg-surface-elevated animate-pulse" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-44 rounded-2xl bg-surface-elevated animate-pulse"
              />
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5">
              <StreakCard
                profile={overview.profile}
                isTodayNoSpend={overview.isTodayNoSpend}
                hasTodayCheckin={overview.hasTodayCheckin}
                hasTodayExpense={overview.hasTodayExpense}
                isMarkingNoSpend={isMarkingNoSpend}
                onMarkNoSpendDay={handleMarkNoSpend}
                errorMessage={errorMessage}
              />
            </div>

            <div className="lg:col-span-7 flex flex-col gap-4">
              {/* 3 Kartu Statistik Gamifikasi */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Card variant="subtle" padding="sm">
                  <div className="flex items-center gap-2 text-muted text-xs font-medium">
                    <Flame className="h-4 w-4 text-streak" />
                    Streak Terpanjang
                  </div>
                  <p className="text-2xl font-bold font-numeric text-primary mt-1.5">
                    {overview.profile.longest_streak}{' '}
                    <span className="text-xs font-medium text-muted">hari</span>
                  </p>
                </Card>

                <Card variant="subtle" padding="sm">
                  <div className="flex items-center gap-2 text-muted text-xs font-medium">
                    <ShieldCheck className="h-4 w-4 text-accent" />
                    Total No-Spend
                  </div>
                  <p className="text-2xl font-bold font-numeric text-primary mt-1.5">
                    {overview.profile.total_no_spend_days}{' '}
                    <span className="text-xs font-medium text-muted">hari</span>
                  </p>
                </Card>

                <Card variant="subtle" padding="sm">
                  <div className="flex items-center gap-2 text-muted text-xs font-medium">
                    <Award className="h-4 w-4 text-transfer" />
                    Badge Terbuka
                  </div>
                  <p className="text-2xl font-bold font-numeric text-primary mt-1.5">
                    {unlockedCount}
                    <span className="text-sm font-medium text-muted">
                      /{overview.badges.length}
                    </span>
                  </p>
                </Card>
              </div>

              {/* Riwayat Check-in 7 Hari Terakhir */}
              <Card
                variant="streak"
                className="flex-1 flex flex-col justify-between"
              >
                <div>
                  <h2 className="text-base font-bold text-primary">
                    Aktivitas 7 Hari Terakhir
                  </h2>
                  <p className="text-xs text-muted mt-0.5">
                    Setiap hari dengan transaksi tercatat atau No-Spend Day
                    mempertahankan streak harianmu.
                  </p>
                </div>

                <div className="grid grid-cols-7 gap-1 sm:gap-2 mt-4">
                  {last7Days.map((day) => {
                    const source = day.checkin?.source ?? null;
                    const badgeStyle =
                      source === 'no_spend_day'
                        ? 'bg-streak-soft text-streak border-streak/50'
                        : source === 'transaction'
                          ? 'bg-accent-soft text-accent border-accent/50'
                          : 'bg-surface-elevated text-muted border-border-subtle';

                    return (
                      <div
                        key={day.date}
                        className={[
                          'flex flex-col items-center justify-center py-2 px-1 sm:p-2 rounded-xl border text-center min-w-0',
                          day.isToday
                            ? 'border-[1.5px] border-border-strong shadow-[var(--shadow-neo)]'
                            : '',
                          badgeStyle,
                        ].join(' ')}
                      >
                        <span className="text-[10px] font-semibold font-numeric truncate max-w-full sm:hidden">
                          {day.date.slice(8)}
                        </span>
                        <span className="text-[10px] font-semibold font-numeric truncate max-w-full hidden sm:inline">
                          {day.label}
                        </span>
                        <span className="mt-1.5 flex items-center justify-center">
                          {source === 'no_spend_day' ? (
                            <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          ) : source === 'transaction' ? (
                            <Flame className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          ) : (
                            <span className="w-2 h-2 rounded-full bg-border-subtle my-1" />
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-4 mt-4 pt-3 border-t border-border-subtle text-[11px] font-medium text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5 text-accent" />
                    Check-in Transaksi (+10 XP)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-streak" />
                    No-Spend Day (+20 XP)
                  </span>
                </div>
              </Card>
            </div>
          </div>

          {/* Galeri 8 Badge */}
          <section className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-bold text-primary">
                Galeri Badge
              </h2>
              {errorMessage && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void loadGamification()}
                >
                  Muat Ulang
                </Button>
              )}
            </div>
            <BadgeGrid badges={overview.badges} />
          </section>
        </>
      )}
      {/* Modal Ubah Foto Profil */}
      <AvatarPickerModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
        currentAvatarUrl={user?.avatarUrl ?? null}
        googleAvatarUrl={googleAvatarUrl}
        hasCustomAvatar={hasCustomAvatar}
        displayName={user?.displayName ?? 'Pengguna Narauang'}
        mode={mode}
        onSave={handleSaveAvatar}
      />
    </div>
  );
}
