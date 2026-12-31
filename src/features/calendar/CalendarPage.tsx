import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Repeat, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useToast } from '../../app/ToastProvider';
import { Badge, Button, Card, Modal } from '../../components/ui';
import {
  DEFAULT_USD_TO_IDR_RATE,
  formatCurrency,
  formatExchangeRate,
} from '../../lib/currency';
import { emitDataChanged, subscribeDataChanged } from '../../lib/dataEvents';
import {
  addMonths,
  getCalendarMonthGrid,
  getMonthRange,
  getTodayDateString,
  parseLocalDate,
} from '../../lib/date';
import { getPageCache, setPageCache } from '../../lib/pageCache';
import { useRepository } from '../../repositories/RepositoryContext';
import { buildCalendarDebtEventsMap } from '../../services/debtService';
import { buildCalendarSubscriptionsMap } from '../../services/subscriptionService';
import {
  buildCalendarDaySummaries,
  deleteTransaction,
  fetchTransactionsWithRelations,
  filterTransactionsByCurrency,
} from '../../services/transactionService';
import type {
  AnalyticsCurrencyFilter,
  DailyCheckin,
  Debt,
  Subscription,
  TransactionWithRelations,
} from '../../types';
import { useAuth } from '../auth/AuthContext';
import { TransactionFormModal } from '../transactions/TransactionFormModal';
import { CashflowCalendar } from './CashflowCalendar';
import { DayTransactionsPanel } from './DayTransactionsPanel';

interface CalendarMonthCache {
  transactions: TransactionWithRelations[];
  checkins: DailyCheckin[];
  debts: Debt[];
  subscriptions: Subscription[];
  usdToIdrRate: number;
}

const CURRENCY_FILTER_TABS: {
  value: AnalyticsCurrencyFilter;
  label: string;
}[] = [
  { value: 'IDR', label: 'IDR' },
  { value: 'USD', label: 'USD' },
  { value: 'COMBINED_IDR', label: 'Gabungan (IDR)' },
];

export function CalendarPage() {
  const repository = useRepository();
  const { user } = useAuth();
  const { showToast } = useToast();
  const today = getTodayDateString();

  const [referenceDate, setReferenceDate] = useState(today);
  const [selectedDate, setSelectedDate] = useState(today);
  const [currencyFilter, setCurrencyFilter] =
    useState<AnalyticsCurrencyFilter>('IDR');

  const visibleGridBounds = useMemo(() => {
    const cells = getCalendarMonthGrid(referenceDate);
    return {
      startDate: cells[0]?.date ?? getMonthRange(referenceDate).startDate,
      endDate:
        cells[cells.length - 1]?.date ?? getMonthRange(referenceDate).endDate,
    };
  }, [referenceDate]);

  const cacheScope = `${repository.mode}:${user?.id ?? 'anon'}`;
  const monthCacheKey = `calendar:${visibleGridBounds.startDate}:${visibleGridBounds.endDate}`;
  const initialCached = getPageCache<CalendarMonthCache>(
    cacheScope,
    monthCacheKey,
  );

  const [transactions, setTransactions] = useState<TransactionWithRelations[]>(
    () => initialCached?.transactions ?? [],
  );
  const [checkins, setCheckins] = useState<DailyCheckin[]>(
    () => initialCached?.checkins ?? [],
  );
  const [debts, setDebts] = useState<Debt[]>(() => initialCached?.debts ?? []);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>(
    () => initialCached?.subscriptions ?? [],
  );
  const [usdToIdrRate, setUsdToIdrRate] = useState<number>(
    () => initialCached?.usdToIdrRate ?? DEFAULT_USD_TO_IDR_RATE,
  );
  const [isLoading, setIsLoading] = useState(!initialCached);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modal tambah/edit/hapus transaksi
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formDefaultDate, setFormDefaultDate] = useState<string>(today);
  const [editingTx, setEditingTx] = useState<TransactionWithRelations | null>(
    null,
  );
  const [deletingTx, setDeletingTx] = useState<TransactionWithRelations | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const hasLoadedOnceRef = useRef(Boolean(initialCached));

  const loadCalendarData = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!options?.silent && !hasLoadedOnceRef.current) {
        setIsLoading(true);
      }
      setErrorMessage(null);
      try {
        const [txResult, monthCheckins, prefs, debtList, subscriptionList] =
          await Promise.all([
            fetchTransactionsWithRelations(repository, {
              startDate: visibleGridBounds.startDate,
              endDate: visibleGridBounds.endDate,
            }),
            repository.gamification.getCheckins({
              startDate: visibleGridBounds.startDate,
              endDate: visibleGridBounds.endDate,
            }),
            repository.preferences.get(),
            repository.debts.listDebts(),
            repository.subscriptions.list(),
          ]);

        const rate = prefs.usd_to_idr_rate || DEFAULT_USD_TO_IDR_RATE;
        setTransactions(txResult.items);
        setCheckins(monthCheckins);
        setDebts(debtList);
        setSubscriptions(subscriptionList);
        setUsdToIdrRate(rate);
        hasLoadedOnceRef.current = true;
        setPageCache<CalendarMonthCache>(cacheScope, monthCacheKey, {
          transactions: txResult.items,
          checkins: monthCheckins,
          debts: debtList,
          subscriptions: subscriptionList,
          usdToIdrRate: rate,
        });
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Gagal memuat data kalender.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [
      repository,
      cacheScope,
      monthCacheKey,
      visibleGridBounds.startDate,
      visibleGridBounds.endDate,
    ],
  );

  useEffect(() => {
    void loadCalendarData({ silent: hasLoadedOnceRef.current });
  }, [loadCalendarData]);

  useEffect(() => {
    return subscribeDataChanged((domain) => {
      if (
        domain === 'transactions' ||
        domain === 'wallets' ||
        domain === 'categories' ||
        domain === 'debts' ||
        domain === 'subscriptions' ||
        domain === 'all'
      ) {
        void loadCalendarData({ silent: true });
      }
    });
  }, [loadCalendarData]);

  const debtEventsByDate = useMemo(
    () => buildCalendarDebtEventsMap(debts),
    [debts],
  );

  const selectedDayDebtEvents = useMemo(
    () => debtEventsByDate.get(selectedDate) ?? [],
    [debtEventsByDate, selectedDate],
  );

  const subscriptionsByDate = useMemo(
    () => buildCalendarSubscriptionsMap(subscriptions),
    [subscriptions],
  );

  const selectedDaySubscriptions = useMemo(
    () => subscriptionsByDate.get(selectedDate) ?? [],
    [subscriptionsByDate, selectedDate],
  );

  const activeSubscriptionCount = useMemo(
    () => subscriptions.filter((sub) => sub.status === 'active').length,
    [subscriptions],
  );

  const daySummaries = useMemo(
    () =>
      buildCalendarDaySummaries({
        transactions,
        checkins,
        currencyFilter,
        usdToIdrRate,
      }),
    [transactions, checkins, currencyFilter, usdToIdrRate],
  );

  // Ringkasan khusus bulan yang sedang dilihat (mengabaikan tanggal padding bulan lain)
  const monthlyTotals = useMemo(() => {
    const { startDate, endDate } = getMonthRange(referenceDate);
    let income = 0;
    let expense = 0;

    for (const [date, summary] of daySummaries.entries()) {
      if (date >= startDate && date <= endDate) {
        income += summary.income;
        expense += summary.expense;
      }
    }

    return {
      income,
      expense,
      net: income - expense,
    };
  }, [daySummaries, referenceDate]);

  const selectedDayTransactions = useMemo(() => {
    const filtered = filterTransactionsByCurrency(transactions, currencyFilter);
    return filtered.filter((tx) => tx.transaction_date === selectedDate);
  }, [transactions, currencyFilter, selectedDate]);

  const displayCurrency = currencyFilter === 'USD' ? 'USD' : 'IDR';

  const handleSelectDate = (date: string) => {
    setSelectedDate(date);
    const clicked = parseLocalDate(date);
    const currentRef = parseLocalDate(referenceDate);
    if (
      clicked.getMonth() !== currentRef.getMonth() ||
      clicked.getFullYear() !== currentRef.getFullYear()
    ) {
      setReferenceDate(date);
    }
  };

  const handlePrevMonth = () => {
    const nextRef = addMonths(referenceDate, -1);
    setReferenceDate(nextRef);
    setSelectedDate(getMonthRange(nextRef).startDate);
  };

  const handleNextMonth = () => {
    const nextRef = addMonths(referenceDate, 1);
    setReferenceDate(nextRef);
    setSelectedDate(getMonthRange(nextRef).startDate);
  };

  const handleGoToday = () => {
    const currentToday = getTodayDateString();
    setReferenceDate(currentToday);
    setSelectedDate(currentToday);
  };

  const handleOpenAddForDate = (date: string) => {
    setEditingTx(null);
    setFormDefaultDate(date);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (tx: TransactionWithRelations) => {
    setEditingTx(tx);
    setFormDefaultDate(tx.transaction_date);
    setIsFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingTx) return;
    setIsDeleting(true);
    setErrorMessage(null);
    try {
      await deleteTransaction(repository, deletingTx.id);
      setDeletingTx(null);
      emitDataChanged('transactions');
      showToast({
        title: 'Transaksi dihapus',
        description: 'Saldo dompet telah otomatis dipulihkan.',
        variant: 'info',
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menghapus transaksi.',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Halaman (tombol + Catat Transaksi terpusat di Top Navbar Desktop & FAB Mobile) */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
          Kalender Arus Kas
        </h1>
        <p className="text-xs sm:text-sm text-secondary mt-0.5">
          Pantau arus kas harian selama sebulan penuh dan klik tanggal mana
          pun untuk melihat rincian transaksinya.
        </p>
      </div>

      {/* Filter Mata Uang Kalender (IDR default | USD | Gabungan ke IDR) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter mata uang kalender"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-surface-elevated border border-border-subtle"
        >
          {CURRENCY_FILTER_TABS.map((tab) => {
            const active = currencyFilter === tab.value;
            return (
              <button
                key={tab.value}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setCurrencyFilter(tab.value)}
                className={[
                  'px-3.5 py-1.5 rounded-full text-xs sm:text-sm transition-all cursor-pointer',
                  active
                    ? 'bg-surface text-primary border-[1.5px] border-border-strong shadow-[var(--shadow-neo)] font-semibold'
                    : 'text-secondary hover:text-primary font-medium border-[1.5px] border-transparent',
                ].join(' ')}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currencyFilter === 'COMBINED_IDR' && (
            <Badge variant="transfer" mono>
              {formatExchangeRate(usdToIdrRate)}
            </Badge>
          )}

          <Link
            to="/transactions?tab=subscriptions"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-surface border border-border-subtle hover:border-border-strong hover:bg-surface-elevated text-xs font-semibold text-primary transition-all"
          >
            <Repeat
              className="h-3.5 w-3.5 text-subscription shrink-0"
              aria-hidden="true"
            />
            <span>Langganan</span>
            {activeSubscriptionCount > 0 && (
              <span className="font-numeric text-[11px] px-1.5 rounded-full bg-subscription-soft text-subscription">
                {activeSubscriptionCount}
              </span>
            )}
            <ArrowRight
              className="h-3 w-3 text-muted shrink-0"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>

      {/* Ringkasan Bulanan */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <Card variant="subtle" padding="sm">
          <p className="text-xs font-medium text-muted">Pemasukan Bulan Ini</p>
          <p className="text-lg sm:text-xl font-bold font-numeric text-income mt-1">
            +{formatCurrency(monthlyTotals.income, displayCurrency)}
          </p>
        </Card>

        <Card variant="subtle" padding="sm">
          <p className="text-xs font-medium text-muted">
            Pengeluaran Bulan Ini
          </p>
          <p className="text-lg sm:text-xl font-bold font-numeric text-expense mt-1">
            -{formatCurrency(monthlyTotals.expense, displayCurrency)}
          </p>
        </Card>

        <Card variant="subtle" padding="sm">
          <p className="text-xs font-medium text-muted">Arus Kas Bersih</p>
          <p
            className={[
              'text-lg sm:text-xl font-bold font-numeric mt-1',
              monthlyTotals.net > 0
                ? 'text-income'
                : monthlyTotals.net < 0
                  ? 'text-expense'
                  : 'text-primary',
            ].join(' ')}
          >
            {formatCurrency(monthlyTotals.net, displayCurrency, {
              showSign: true,
            })}
          </p>
        </Card>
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
            onClick={() => void loadCalendarData()}
          >
            Muat Ulang
          </Button>
        </div>
      )}

      {/* Grid Kalender 1 Bulan + Panel Rincian Tanggal (proporsi 7/5 lega di desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 min-w-0">
          <CashflowCalendar
            mode="month"
            referenceDate={referenceDate}
            selectedDate={selectedDate}
            daySummaries={daySummaries}
            debtEventsByDate={debtEventsByDate}
            subscriptionsByDate={subscriptionsByDate}
            currencyDisplay={displayCurrency}
            onSelectDate={handleSelectDate}
            onNavigatePrev={handlePrevMonth}
            onNavigateNext={handleNextMonth}
            onGoToday={handleGoToday}
          />
        </div>

        <div className="lg:col-span-5 min-w-0">
          <DayTransactionsPanel
            selectedDate={selectedDate}
            transactions={selectedDayTransactions}
            debtEvents={selectedDayDebtEvents}
            subscriptionEvents={selectedDaySubscriptions}
            daySummary={daySummaries.get(selectedDate)}
            currencyFilter={currencyFilter}
            isLoading={isLoading}
            onAddTransaction={handleOpenAddForDate}
            onEditTransaction={handleOpenEdit}
            onDeleteTransaction={setDeletingTx}
          />
        </div>
      </div>

      {/* Modal Tambah / Edit Transaksi */}
      <TransactionFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        transaction={editingTx}
        defaultDate={formDefaultDate}
      />

      {/* Modal Konfirmasi Hapus */}
      <Modal
        isOpen={Boolean(deletingTx)}
        onClose={() => {
          if (!isDeleting) setDeletingTx(null);
        }}
        title="Hapus Transaksi?"
        size="sm"
      >
        {deletingTx && (
          <div className="space-y-4">
            <div className="rounded-xl bg-expense-soft border border-expense/40 p-3.5 flex items-start gap-2.5">
              <AlertTriangle
                className="h-4 w-4 text-expense shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="text-xs leading-relaxed text-secondary space-y-1">
                <p className="font-bold text-primary">
                  {deletingTx.type === 'transfer'
                    ? `Transfer ${deletingTx.wallet?.name ?? ''} → ${deletingTx.destination_wallet?.name ?? ''}`
                    : deletingTx.category?.name ?? 'Tanpa Kategori'}
                </p>
                <p className="font-numeric font-semibold text-expense">
                  {formatCurrency(
                    deletingTx.amount,
                    deletingTx.wallet?.currency ?? 'IDR',
                  )}
                </p>
                <p>
                  Menghapus transaksi ini akan otomatis memulihkan saldo dompet
                  yang terpengaruh.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                disabled={isDeleting}
                onClick={() => setDeletingTx(null)}
              >
                Batal
              </Button>
              <Button
                variant="danger"
                isLoading={isDeleting}
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={() => void handleConfirmDelete()}
              >
                Hapus Transaksi
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
