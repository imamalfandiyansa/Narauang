import { useCallback, useEffect, useMemo, useState } from 'react';
import { LayoutGrid, SlidersHorizontal, Trophy } from 'lucide-react';
import { Button, Card } from '../../components/ui';
import { DEFAULT_USD_TO_IDR_RATE } from '../../lib/currency';
import { emitDataChanged, subscribeDataChanged } from '../../lib/dataEvents';
import { formatDisplayDate, getTodayDateString } from '../../lib/date';
import { useRepository } from '../../repositories/RepositoryContext';
import {
  evaluateAndSyncGamification,
  fetchGamificationOverview,
  markNoSpendDay,
  type GamificationOverview,
} from '../../services/gamificationService';
import { fetchTransactionsWithRelations } from '../../services/transactionService';
import type {
  HomeWidgetConfig,
  HomeWidgetId,
  TransactionWithRelations,
  UserPreferences,
  Wallet,
} from '../../types';
import { useAuth } from '../auth/AuthContext';
import {
  CustomizeHomeModal,
  normalizeHomeWidgets,
} from './CustomizeHomeModal';
import { BalanceSummaryWidget } from './widgets/BalanceSummaryWidget';
import { CashflowCalendarWidget } from './widgets/CashflowCalendarWidget';
import { CategoryDonutWidget } from './widgets/CategoryDonutWidget';
import { GamificationStreakWidget } from './widgets/GamificationStreakWidget';
import { IncomeExpenseWidget } from './widgets/IncomeExpenseWidget';
import { RecentTransactionsWidget } from './widgets/RecentTransactionsWidget';

const WIDGET_COL_SPANS: Record<HomeWidgetId, string> = {
  balance_summary: 'md:col-span-7',
  gamification_streak: 'md:col-span-5',
  cashflow_calendar: 'md:col-span-7',
  recent_transactions: 'md:col-span-5',
  income_expense_chart: 'md:col-span-7',
  category_donut: 'md:col-span-5',
};

export function HomePage() {
  const repository = useRepository();
  const { user } = useAuth();

  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<TransactionWithRelations[]>(
    [],
  );
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [gamification, setGamification] = useState<GamificationOverview | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [badgeToast, setBadgeToast] = useState<string | null>(null);
  const [isMarkingNoSpend, setIsMarkingNoSpend] = useState(false);
  const [noSpendFeedback, setNoSpendFeedback] = useState<string | null>(null);
  const [noSpendError, setNoSpendError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [txResult, prefs, gami] = await Promise.all([
        fetchTransactionsWithRelations(repository),
        repository.preferences.get(),
        fetchGamificationOverview(repository),
      ]);

      setWallets(txResult.wallets);
      setTransactions(txResult.items);
      setPreferences(prefs);
      setGamification(gami);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal memuat dashboard Home.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [repository]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    return subscribeDataChanged(() => {
      void loadDashboard();
    });
  }, [loadDashboard]);

  const orderedWidgets = useMemo(
    () => normalizeHomeWidgets(preferences?.home_widgets),
    [preferences?.home_widgets],
  );

  const visibleWidgets = useMemo(
    () => orderedWidgets.filter((w) => w.visible),
    [orderedWidgets],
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

    try {
      const gamiResult = await evaluateAndSyncGamification(repository);
      if (gamiResult.newlyUnlockedBadges.length > 0) {
        const names = gamiResult.newlyUnlockedBadges
          .map((b) => b.name)
          .join(', ');
        setBadgeToast(
          `Badge baru terbuka: ${names} (+${gamiResult.xpAdded} XP)!`,
        );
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
      if (result.newlyUnlockedBadges.length > 0) {
        const names = result.newlyUnlockedBadges.map((b) => b.name).join(', ');
        setBadgeToast(
          `Badge baru terbuka: ${names} (+${result.xpAdded} XP)!`,
        );
      }
      setNoSpendFeedback(
        result.xpAdded > 0
          ? `No-Spend Day tercatat! Streak ${result.profile.current_streak} hari (+${result.xpAdded} XP).`
          : 'No-Spend Day hari ini sudah tercatat.',
      );
      emitDataChanged('gamification');
    } catch (err) {
      setNoSpendError(
        err instanceof Error
          ? err.message
          : 'Gagal mencatat No-Spend Day hari ini.',
      );
    } finally {
      setIsMarkingNoSpend(false);
    }
  };

  const renderWidget = (widgetId: HomeWidgetId) => {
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
      case 'cashflow_calendar':
        return (
          <CashflowCalendarWidget
            transactions={transactions}
            checkins={gamification?.checkins ?? []}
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
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Home */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
            Ringkasan, {user?.displayName?.split(' ')[0] ?? 'Pengguna'}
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

      {/* Notifikasi Badge Baru Terbuka */}
      {badgeToast && (
        <div
          role="status"
          className="bg-surface border-[1.5px] border-border-strong shadow-[var(--shadow-neo-hover)] rounded-xl px-4 py-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-streak-soft text-streak flex items-center justify-center shrink-0">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="text-xs sm:text-sm font-semibold text-primary">
              {badgeToast}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBadgeToast(null)}
            className="text-xs font-semibold text-accent hover:underline cursor-pointer shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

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

      {/* Bento Grid 12 Kolom (Desktop) / 1 Kolom (Mobile) */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-5">
          <div className="md:col-span-7 h-56 rounded-2xl bg-surface-elevated animate-pulse" />
          <div className="md:col-span-5 h-56 rounded-2xl bg-surface-elevated animate-pulse" />
          <div className="md:col-span-7 h-72 rounded-2xl bg-surface-elevated animate-pulse" />
          <div className="md:col-span-5 h-72 rounded-2xl bg-surface-elevated animate-pulse" />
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
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-5 items-start">
          {visibleWidgets.map((widget) => {
            const colSpanClass =
              visibleWidgets.length === 1
                ? 'md:col-span-12'
                : WIDGET_COL_SPANS[widget.id];
            return (
              <div key={widget.id} className={`${colSpanClass} min-w-0`}>
                {renderWidget(widget.id)}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Atur Home */}
      <CustomizeHomeModal
        isOpen={isCustomizeOpen}
        onClose={() => setIsCustomizeOpen(false)}
        widgets={orderedWidgets}
        onSave={handleSaveWidgetOrder}
      />
    </div>
  );
}
