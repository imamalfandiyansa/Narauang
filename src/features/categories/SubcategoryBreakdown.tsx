import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Layers } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardTitle,
  CategoryIcon,
} from '../../components/ui';
import {
  DEFAULT_USD_TO_IDR_RATE,
  formatCurrency,
  formatExchangeRate,
} from '../../lib/currency';
import { subscribeDataChanged } from '../../lib/dataEvents';
import {
  addMonths,
  formatMonthYear,
  getMonthRange,
  getTodayDateString,
} from '../../lib/date';
import { useRepository } from '../../repositories/RepositoryContext';
import {
  buildSubcategoryBreakdown,
  getAnalyticsDisplayCurrency,
} from '../../services/analyticsService';
import { fetchTransactionsWithRelations } from '../../services/transactionService';
import type {
  AnalyticsCurrencyFilter,
  CategoryType,
  TransactionWithRelations,
} from '../../types';

const CURRENCY_TABS: { value: AnalyticsCurrencyFilter; label: string }[] = [
  { value: 'IDR', label: 'IDR' },
  { value: 'USD', label: 'USD' },
  { value: 'COMBINED_IDR', label: 'Gabungan (IDR)' },
];

export interface SubcategoryBreakdownProps {
  targetType?: CategoryType;
}

export function SubcategoryBreakdown({
  targetType = 'expense',
}: SubcategoryBreakdownProps) {
  const repository = useRepository();

  const [referenceDate, setReferenceDate] = useState(getTodayDateString());
  const [currencyFilter, setCurrencyFilter] =
    useState<AnalyticsCurrencyFilter>('IDR');
  const [transactions, setTransactions] = useState<TransactionWithRelations[]>(
    [],
  );
  const [usdToIdrRate, setUsdToIdrRate] = useState<number>(
    DEFAULT_USD_TO_IDR_RATE,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const monthRange = useMemo(
    () => getMonthRange(referenceDate),
    [referenceDate],
  );

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [txResult, prefs] = await Promise.all([
        fetchTransactionsWithRelations(repository, {
          startDate: monthRange.startDate,
          endDate: monthRange.endDate,
        }),
        repository.preferences.get(),
      ]);

      setTransactions(txResult.items);
      setUsdToIdrRate(prefs.usd_to_idr_rate || DEFAULT_USD_TO_IDR_RATE);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Gagal memuat rincian pengeluaran sub-kategori.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [repository, monthRange.startDate, monthRange.endDate]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    return subscribeDataChanged((domain) => {
      if (
        domain === 'transactions' ||
        domain === 'categories' ||
        domain === 'preferences' ||
        domain === 'all'
      ) {
        void loadData();
      }
    });
  }, [loadData]);

  const breakdown = useMemo(
    () =>
      buildSubcategoryBreakdown(
        transactions,
        {
          currency: currencyFilter,
          walletId: 'ALL',
          period: 'monthly',
          referenceDate,
        },
        usdToIdrRate,
        targetType,
      ),
    [transactions, currencyFilter, referenceDate, usdToIdrRate, targetType],
  );

  const displayCurrency = getAnalyticsDisplayCurrency(currencyFilter);

  return (
    <div className="space-y-4">
      {/* Kontrol Bulan & Mata Uang */}
      <Card variant="subtle" padding="sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="icon"
              className="h-8 w-8"
              onClick={() => setReferenceDate(addMonths(referenceDate, -1))}
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-bold text-primary capitalize px-2 font-numeric">
              {formatMonthYear(referenceDate)}
            </span>
            <Button
              variant="secondary"
              size="icon"
              className="h-8 w-8"
              onClick={() => setReferenceDate(addMonths(referenceDate, 1))}
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Filter mata uang rincian sub-kategori"
              className="inline-flex items-center p-1 rounded-full bg-surface-elevated border border-border-subtle"
            >
              {CURRENCY_TABS.map((tab) => {
                const active = currencyFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setCurrencyFilter(tab.value)}
                    className={[
                      'px-3 py-1 rounded-full text-xs transition-all cursor-pointer',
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

            {currencyFilter === 'COMBINED_IDR' && (
              <Badge variant="transfer" mono>
                {formatExchangeRate(usdToIdrRate)}
              </Badge>
            )}
          </div>
        </div>
      </Card>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl bg-expense-soft border border-expense/40 px-4 py-3 text-xs font-medium text-expense"
        >
          {errorMessage}
        </div>
      )}

      {/* Total Ringkas */}
      {!isLoading && breakdown.totalAmount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Total {targetType === 'expense' ? 'Pengeluaran' : 'Pemasukan'} Bulan
            Ini
          </p>
          <p
            className={[
              'text-base sm:text-lg font-bold font-numeric',
              targetType === 'expense' ? 'text-expense' : 'text-income',
            ].join(' ')}
          >
            {formatCurrency(breakdown.totalAmount, displayCurrency)}
          </p>
        </div>
      )}

      {/* Daftar Breakdown Per Induk & Sub-Kategori */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-44 rounded-2xl bg-surface-elevated animate-pulse"
            />
          ))}
        </div>
      ) : breakdown.items.length === 0 ? (
        <Card variant="subtle" className="py-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-surface-elevated border border-border-subtle flex items-center justify-center text-muted mx-auto mb-3">
            <Layers className="h-7 w-7" aria-hidden="true" />
          </div>
          <h3 className="text-base font-bold text-primary">
            Belum ada rincian {targetType === 'expense' ? 'pengeluaran' : 'pemasukan'}
          </h3>
          <p className="text-sm text-secondary mt-1 max-w-sm mx-auto">
            Tidak ada transaksi tercatat pada {formatMonthYear(referenceDate)}{' '}
            untuk mata uang ini.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {breakdown.items.map((parent) => (
            <Card key={parent.categoryId} variant="analytics" className="space-y-3.5">
              {/* Header Kategori Induk */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <CategoryIcon
                    iconName={parent.icon}
                    color={parent.color}
                    size="md"
                  />
                  <div className="min-w-0">
                    <CardTitle className="truncate">{parent.name}</CardTitle>
                    <CardDescription className="font-numeric">
                      {parent.transactionCount} transaksi ·{' '}
                      {parent.percentage.toFixed(1)}% dari total
                    </CardDescription>
                  </div>
                </div>

                <p className="text-sm sm:text-base font-bold font-numeric text-primary shrink-0">
                  {formatCurrency(parent.totalAmount, displayCurrency)}
                </p>
              </div>

              {/* Bar proporsi induk terhadap total keseluruhan */}
              <div className="h-2 w-full rounded-full bg-surface-elevated overflow-hidden border border-border-subtle">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.max(2, parent.percentage))}%`,
                    backgroundColor: parent.color,
                  }}
                />
              </div>

              {/* Daftar Sub-Kategori */}
              {parent.subcategories && parent.subcategories.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border-subtle">
                  {parent.subcategories.map((sub) => (
                    <div
                      key={sub.categoryId}
                      className="p-2.5 rounded-xl bg-surface-elevated border border-border-subtle space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <CategoryIcon
                            iconName={sub.icon}
                            color={sub.color}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-primary truncate">
                              {sub.name}
                            </p>
                            <p className="text-[11px] text-muted font-numeric">
                              {sub.transactionCount} transaksi
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0 font-numeric">
                          <p className="text-xs sm:text-sm font-bold text-primary">
                            {formatCurrency(sub.totalAmount, displayCurrency)}
                          </p>
                          <p className="text-[11px] font-semibold text-muted">
                            {sub.percentage.toFixed(1)}%
                          </p>
                        </div>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-surface overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, Math.max(3, sub.percentage))}%`,
                            backgroundColor: sub.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
