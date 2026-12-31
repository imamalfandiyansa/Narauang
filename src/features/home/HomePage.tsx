import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGrid, SlidersHorizontal } from 'lucide-react';
import { useToast } from '../../app/ToastProvider';
import { Button, Card, StaggerItem } from '../../components/ui';
import { DEFAULT_USD_TO_IDR_RATE } from '../../lib/currency';
import { emitDataChanged, subscribeDataChanged } from '../../lib/dataEvents';
import { formatDisplayDate, getTodayDateString } from '../../lib/date';
import {
  distributeWidgetsToMasonryColumns,
  normalizeHomeWidgets,
} from '../../lib/homeWidgets';
import {
  hasCompletedOnboarding,
  markOnboardingCompleted,
} from '../../lib/onboarding';
import { getPageCache, setPageCache } from '../../lib/pageCache';
import { useRepository } from '../../repositories/RepositoryContext';
import {
  evaluateAndSyncGamification,
  fetchGamificationOverview,
  markNoSpendDay,
  type GamificationOverview,
} from '../../services/gamificationService';
import { fetchTransactionsWithRelations } from '../../services/transactionService';
import type {
  Debt,
  HomeWidgetConfig,
  HomeWidgetId,
  Subscription,
  TransactionWithRelations,
  UserPreferences,
  Wallet,
} from '../../types';
import { useAuth } from '../auth/AuthContext';
import { CustomizeHomeModal } from './CustomizeHomeModal';
import { OnboardingTourModal } from './OnboardingTourModal';
import { BalanceSummaryWidget } from './widgets/BalanceSummaryWidget';
import { CashflowCalendarWidget } from './widgets/CashflowCalendarWidget';
import { CategoryDonutWidget } from './widgets/CategoryDonutWidget';
import { GamificationStreakWidget } from './widgets/GamificationStreakWidget';
import { IncomeExpenseWidget } from './widgets/IncomeExpenseWidget';
import { RecentTransactionsWidget } from './widgets/RecentTransactionsWidget';
import { UpcomingBillsWidget } from './widgets/UpcomingBillsWidget';
import { WalletCardsWidget } from './widgets/WalletCardsWidget';

interface HomeDashboardCache {
  wallets: Wallet[];
  transactions: TransactionWithRelations[];
  debts: Debt[];
  subscriptions: Subscription[];
  preferences: UserPreferences;
  gamification: GamificationOverview;
}

function useIsLargeDesktop(): boolean {
  const [isLarge, setIsLarge] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(min-width: 1024px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const handler = (event: MediaQueryListEvent) => setIsLarge(event.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return isLarge;
}

export function HomePage() {
  const repository = useRepository();
  const { user, mode } = useAuth();
  const { showToast, showBadgeToast } = useToast();
  const isLargeDesktop = useIsLargeDesktop();

  const cacheScope = `${repository.mode}:${user?.id ?? 'anon'}`;
  const initialCached = getPageCache<HomeDashboardCache>(cacheScope, 'home');

  const [wallets, setWallets] = useState<Wallet[]>(
    () => initialCached?.wallets ?? [],
  );
  const [transactions, setTransactions] = useState<TransactionWithRelations[]>(
    () => initialCached?.transactions ?? [],
  );
  const [debts, setDebts] = useState<Debt[]>(() => initialCached?.debts ?? []);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>(
    () => initialCached?.subscriptions ?? [],
  );
  const [preferences, setPreferences] = useState<UserPreferences | null>(
    () => initialCached?.preferences ?? null,
  );
  const [gamification, setGamification] = useState<GamificationOverview | null>(
    () => initialCached?.gamification ?? null,
  );
  const [isLoading, setIsLoading] = useState(!initialCached);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isMarkingNoSpend, setIsMarkingNoSpend] = useState(false);
  const [noSpendFeedback, setNoSpendFeedback] = useState<string | null>(null);
  const [noSpendError, setNoSpendError] = useState<string | null>(null);

  const hasLoadedOnceRef = useRef(Boolean(initialCached));

  const loadDashboard = useCallback(
    async (options?: { silent?: boolean }) => {
      const shouldShowSkeleton = !options?.silent && !hasLoadedOnceRef.current;
      if (shouldShowSkeleton) {
        setIsLoading(true);
      }
      setErrorMessage(null);
      try {
        const [txResult, prefs, gami, debtList, subscriptionList] =
          await Promise.all([
            fetchTransactionsWithRelations(repository),
            repository.preferences.get(),
            fetchGamificationOverview(repository),
            repository.debts.listDebts(),
            repository.subscriptions.list(),
          ]);

        setWallets(txResult.wallets);
        setTransactions(txResult.items);
        setDebts(debtList);
        setSubscriptions(subscriptionList);
        setPreferences(prefs);
        setGamification(gami);
        hasLoadedOnceRef.current = true;
        setPageCache<HomeDashboardCache>(cacheScope, 'home', {
          wallets: txResult.wallets,
          transactions: txResult.items,
          debts: debtList,
          subscriptions: subscriptionList,
          preferences: prefs,
          gamification: gami,
        });
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Gagal memuat dashboard Home.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [repository, cacheScope],
  );

  useEffect(() => {
    void loadDashboard({ silent: hasLoadedOnceRef.current });
  }, [loadDashboard]);

  useEffect(() => {
    return subscribeDataChanged(() => {
      void loadDashboard({ silent: true });
    });
  }, [loadDashboard]);

  // Tampilkan Tutorial Onboarding 4 langkah otomatis 1 kali bagi pengguna baru / Mode Demo pertama kali
  useEffect(() => {
    if (isLoading || !user || !mode) return;
    if (hasCompletedOnboarding(user.id, mode)) return;

    const timer = window.setTimeout(() => {
      setIsOnboardingOpen(true);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [isLoading, user, mode]);

  const handleCompleteOnboarding = () => {
    if (user && mode) {
      markOnboardingCompleted(user.id, mode);
    }
    setIsOnboardingOpen(false);
  };

  const orderedWidgets = useMemo(
    () =>
      normalizeHomeWidgets(preferences?.home_widgets, {
        hasCustomizedHome: preferences?.has_customized_home,
      }),
    [preferences?.home_widgets, preferences?.has_customized_home],
  );

  const visibleWidgets = useMemo(
    () => orderedWidgets.filter((w) => w.visible),
    [orderedWidgets],
  );

  const masonryColumns = useMemo(
    () => distributeWidgetsToMasonryColumns(visibleWidgets),
    [visibleWidgets],
  );

  const usdToIdrRate =
    preferences?.usd_to_idr_rate || DEFAULT_USD_TO_IDR_RATE;

  const handleToggleCombinedBalance = async (nextValue: boolean) => {
    if (!preferences) return;
    // Optimistic UI update
    setPreferences({ ...preferences, show_combined_balance: nextValue });
    try {
      const updated = await repository.preferences.update({
        show_combined_balance: nextValue,
      });
      setPreferences(updated);
      emitDataChanged('preferences');
    } catch {
      setPreferences(preferences);
    }
  };

  const handleSaveWidgetOrder = async (nextWidgets: HomeWidgetConfig[]) => {
    const updated = await repository.preferences.update({
      home_widgets: nextWidgets,
      has_customized_home: true,
    });
    setPreferences(updated);
    emitDataChanged('preferences');
    showToast({
      title: 'Susunan Home tersimpan',
      description: 'Tampilan dashboard diperbarui sesuai pilihanmu.',
      variant: 'success',
    });

    try {
      const gamiResult = await evaluateAndSyncGamification(repository);
      for (const badge of gamiResult.newlyUnlockedBadges) {
        showBadgeToast(badge.name, badge.xp_reward);
      }
      emitDataChanged('gamification');
    } catch {
      // Abaikan jika evaluasi badge gagal sementara
    }
  };

  const handleMarkNoSpend = async () => {
    setIsMarkingNoSpend(true);
    setNoSpendFeedback(null);
    setNoSpendError(null);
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
          description: 'Hari tanpa pengeluaran hari ini sudah aktif.',
          variant: 'info',
        });
      }

      for (const badge of result.newlyUnlockedBadges) {
        showBadgeToast(badge.name, badge.xp_reward);
      }

      emitDataChanged('gamification');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal mencatat No-Spend Day hari ini.';
      setNoSpendError(msg);
      showToast({
        title: 'Tidak dapat klaim No-Spend Day',
        description: msg,
        variant: 'error',
      });
    } finally {
      setIsMarkingNoSpend(false);
    }
  };

  const renderWidget = (widgetId: HomeWidgetId, isFullWidth: boolean) => {
    switch (widgetId) {
      case 'balance_summary':
        return (
          <BalanceSummaryWidget
            wallets={wallets}
            usdToIdrRate={usdToIdrRate}
            showCombinedBalance={Boolean(preferences?.show_combined_balance)}
            onToggleCombinedBalance={handleToggleCombinedBalance}
          />
        );
      case 'wallet_cards':
        return (
          <WalletCardsWidget wallets={wallets} isFullWidth={isFullWidth} />
        );
      case 'cashflow_calendar':
        return (
          <CashflowCalendarWidget
            transactions={transactions}
            checkins={gamification?.checkins ?? []}
            debts={debts}
            subscriptions={subscriptions}
            usdToIdrRate={usdToIdrRate}
          />
        );
      case 'income_expense_chart':
        return (
          <IncomeExpenseWidget
            transactions={transactions}
            wallets={wallets}
            usdToIdrRate={usdToIdrRate}
          />
        );
      case 'category_donut':
        return (
          <CategoryDonutWidget
            transactions={transactions}
            wallets={wallets}
            usdToIdrRate={usdToIdrRate}
            isFullWidth={isFullWidth}
          />
        );
      case 'gamification_streak':
        return gamification ? (
          <GamificationStreakWidget
            overview={gamification}
            isMarkingNoSpend={isMarkingNoSpend}
            onMarkNoSpendDay={handleMarkNoSpend}
            feedbackMessage={noSpendFeedback}
            errorMessage={noSpendError}
          />
        ) : null;
      case 'recent_transactions':
        return <RecentTransactionsWidget transactions={transactions} />;
      case 'upcoming_bills':
        return (
          <UpcomingBillsWidget
            subscriptions={subscriptions}
            debts={debts}
          />
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Home */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
            Ringkasan, {user?.displayName ?? 'Pengguna'}
          </h1>
          <p className="text-xs sm:text-sm text-secondary mt-0.5 font-numeric">
            {formatDisplayDate(getTodayDateString())}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          leftIcon={<SlidersHorizontal className="h-4 w-4" />}
          onClick={() => setIsCustomizeOpen(true)}
        >
          Atur Home
        </Button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl bg-expense-soft border border-expense/40 px-4 py-3 text-xs sm:text-sm font-medium text-expense flex items-center justify-between gap-3"
        >
          <span>{errorMessage}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void loadDashboard()}
          >
            Muat Ulang
          </Button>
        </div>
      )}

      {/* Height-Balanced 2-Column Masonry di Desktop (>= 1024px) | 1 Kolom Berurutan di Mobile/Tablet (< 1024px) */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 items-start">
          <div className="flex flex-col gap-4 lg:gap-5">
            <div className="h-48 rounded-2xl bg-surface-elevated animate-pulse" />
            <div className="h-72 rounded-2xl bg-surface-elevated animate-pulse" />
          </div>
          <div className="flex flex-col gap-4 lg:gap-5">
            <div className="h-52 rounded-2xl bg-surface-elevated animate-pulse" />
            <div className="h-56 rounded-2xl bg-surface-elevated animate-pulse" />
          </div>
        </div>
      ) : visibleWidgets.length === 0 ? (
        <Card variant="subtle" className="py-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-surface-elevated border border-border-subtle flex items-center justify-center text-muted mx-auto mb-3">
            <LayoutGrid className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-primary">
            Semua widget Home sedang disembunyikan
          </h2>
          <p className="text-sm text-secondary mt-1 max-w-sm mx-auto">
            Aktifkan kembali widget yang kamu butuhkan melalui pengaturan Atur
            Home.
          </p>
          <div className="mt-4">
            <Button
              variant="primary"
              size="md"
              leftIcon={<SlidersHorizontal className="h-4 w-4" />}
              onClick={() => setIsCustomizeOpen(true)}
            >
              Atur Home
            </Button>
          </div>
        </Card>
      ) : visibleWidgets.length === 1 ? (
        <div className="grid grid-cols-1 gap-4 lg:gap-5">
          <StaggerItem index={0} className="min-w-0 h-auto">
            {renderWidget(visibleWidgets[0].id, true)}
          </StaggerItem>
        </div>
      ) : isLargeDesktop ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          <div className="flex flex-col gap-5 min-w-0">
            {masonryColumns.leftCol.map((widget, idx) => (
              <StaggerItem
                key={widget.id}
                index={idx * 2}
                className="min-w-0 h-auto"
              >
                {renderWidget(widget.id, false)}
              </StaggerItem>
            ))}
          </div>

          <div className="flex flex-col gap-5 min-w-0">
            {masonryColumns.rightCol.map((widget, idx) => (
              <StaggerItem
                key={widget.id}
                index={idx * 2 + 1}
                className="min-w-0 h-auto"
              >
                {renderWidget(widget.id, false)}
              </StaggerItem>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {visibleWidgets.map((widget, idx) => (
            <StaggerItem
              key={widget.id}
              index={idx}
              className="min-w-0 h-auto"
            >
              {renderWidget(widget.id, false)}
            </StaggerItem>
          ))}
        </div>
      )}

      {/* Modal Atur Home */}
      <CustomizeHomeModal
        isOpen={isCustomizeOpen}
        onClose={() => setIsCustomizeOpen(false)}
        widgets={orderedWidgets}
        onSave={handleSaveWidgetOrder}
      />

      {/* Tutorial Onboarding Interaktif 4 Langkah (otomatis 1x untuk pengguna baru) */}
      <OnboardingTourModal
        isOpen={isOnboardingOpen}
        onClose={handleCompleteOnboarding}
        onComplete={handleCompleteOnboarding}
      />
    </div>
  );
}
