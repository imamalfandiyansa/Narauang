import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, Flame, ShieldCheck, Trophy } from 'lucide-react';
import { useToast } from '../../app/ToastProvider';
import { Badge, Button, Card } from '../../components/ui';
import { emitDataChanged, subscribeDataChanged } from '../../lib/dataEvents';
import { addDays, formatShortDate, getTodayDateString } from '../../lib/date';
import { useRepository } from '../../repositories/RepositoryContext';
import {
  fetchGamificationOverview,
  markNoSpendDay,
  type GamificationOverview,
} from '../../services/gamificationService';
import { BadgeGrid } from './BadgeGrid';
import { StreakCard } from './StreakCard';

export function GamificationPage() {
  const repository = useRepository();
  const { showToast, showBadgeToast } = useToast();

  const [overview, setOverview] = useState<GamificationOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingNoSpend, setIsMarkingNoSpend] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadGamification = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchGamificationOverview(repository);
      setOverview(data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal memuat data pencapaian.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [repository]);

  useEffect(() => {
    void loadGamification();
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
        void loadGamification();
      }
    });
  }, [loadGamification]);

  const handleMarkNoSpend = async () => {
    setIsMarkingNoSpend(true);
    setFeedbackMessage(null);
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

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
            Pencapaian
          </h1>
          <p className="text-xs sm:text-sm text-secondary mt-0.5">
            Bangun kebiasaan finansial sehat lewat streak harian, No-Spend Day,
            XP, dan koleksi badge.
          </p>
        </div>

        {overview && (
          <Badge variant="streak" className="font-numeric">
            <Trophy className="h-3.5 w-3.5" />
            {unlockedCount}/{overview.badges.length} Badge
          </Badge>
        )}
      </div>

      {isLoading || !overview ? (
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
                feedbackMessage={feedbackMessage}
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
              <Card variant="default" className="flex-1 flex flex-col justify-between">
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
    </div>
  );
}
