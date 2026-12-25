import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, BarChart3, PieChart } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui';
import { DEFAULT_USD_TO_IDR_RATE, formatCurrency } from '../../lib/currency';
import { subscribeDataChanged } from '../../lib/dataEvents';
import { getTodayDateString } from '../../lib/date';
import { useRepository } from '../../repositories/RepositoryContext';
import {
  buildIncomeExpenseChartData,
  buildParentCategoryBreakdown,
  getAnalyticsDateRange,
  getAnalyticsDisplayCurrency,
} from '../../services/analyticsService';
import { fetchTransactionsWithRelations } from '../../services/transactionService';
import type {
  AnalyticsFilter,
  TransactionWithRelations,
  Wallet,
} from '../../types';
import { AnalyticsFilterBar } from './AnalyticsFilterBar';
import { CategoryDonutChart } from './CategoryDonutChart';
import { IncomeExpenseChart } from './IncomeExpenseChart';

export function AnalyticsSection() {
  const repository = useRepository();

  const [filter, setFilter] = useState<AnalyticsFilter>({
    currency: 'IDR',
    walletId: 'ALL',
    period: 'monthly',
    referenceDate: getTodayDateString(),
  });

  const [transactions, setTransactions] = useState<TransactionWithRelations[]>(
    [],
  );
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [usdToIdrRate, setUsdToIdrRate] = useState<number>(
    DEFAULT_USD_TO_IDR_RATE,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const dateRange = useMemo(
    () => getAnalyticsDateRange(filter.period, filter.referenceDate),
    [filter.period, filter.referenceDate],
  );

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [txResult, prefs] = await Promise.all([
        fetchTransactionsWithRelations(repository, {
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
        }),
        repository.preferences.get(),
      ]);

      setTransactions(txResult.items);
      setWallets(txResult.wallets);
      setUsdToIdrRate(prefs.usd_to_idr_rate || DEFAULT_USD_TO_IDR_RATE);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal memuat data analitik.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [repository, dateRange.startDate, dateRange.endDate]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    return subscribeDataChanged((domain) => {
      if (
        domain === 'transactions' ||
        domain === 'wallets' ||
        domain === 'categories' ||
        domain === 'preferences' ||
        domain === 'all'
      ) {
        void loadAnalytics();
      }
    });
  }, [loadAnalytics]);

  const currencyDisplay = getAnalyticsDisplayCurrency(filter.currency);

  const cashflowData = useMemo(
    () => buildIncomeExpenseChartData(transactions, filter, usdToIdrRate),
    [transactions, filter, usdToIdrRate],
  );

  const parentBreakdown = useMemo(
    () =>
      buildParentCategoryBreakdown(
        transactions,
        filter,
        usdToIdrRate,
        'expense',
      ),
    [transactions, filter, usdToIdrRate],
  );

  return (
    <div className="space-y-5">
      {/* Filter Bar + Link Rincian Sub-Kategori */}
      <Card variant="analytics" padding="sm">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <AnalyticsFilterBar
              filter={filter}
              wallets={wallets}
              usdToIdrRate={usdToIdrRate}
              onChange={setFilter}
              showPeriodToggle
              showDateNavigation
            />
          </div>

          <Link to="/categories" className="shrink-0 self-start">
            <Button
              variant="secondary"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              Rincian Sub-Kategori
            </Button>
          </Link>
        </div>
      </Card>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl bg-expense-soft border border-expense/40 px-4 py-3 text-xs sm:text-sm font-medium text-expense flex items-center justify-between gap-3"
        >
          <span>{errorMessage}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void loadAnalytics()}
          >
            Muat Ulang
          </Button>
        </div>
      )}

      {/* KPI Ringkas */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-surface-elevated animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <Card variant="subtle" padding="sm">
            <p className="text-xs font-medium text-muted">Total Pemasukan</p>
            <p className="text-lg sm:text-xl font-bold font-numeric text-income mt-1">
              +{formatCurrency(cashflowData.totalIncome, currencyDisplay)}
            </p>
          </Card>

          <Card variant="subtle" padding="sm">
            <p className="text-xs font-medium text-muted">Total Pengeluaran</p>
            <p className="text-lg sm:text-xl font-bold font-numeric text-expense mt-1">
              -{formatCurrency(cashflowData.totalExpense, currencyDisplay)}
            </p>
          </Card>

          <Card variant="subtle" padding="sm">
            <p className="text-xs font-medium text-muted">Arus Kas Bersih</p>
            <p
              className={[
                'text-lg sm:text-xl font-bold font-numeric mt-1',
                cashflowData.net > 0
                  ? 'text-income'
                  : cashflowData.net < 0
                    ? 'text-expense'
                    : 'text-primary',
              ].join(' ')}
            >
              {formatCurrency(cashflowData.net, currencyDisplay, {
                showSign: true,
              })}
            </p>
          </Card>
        </div>
      )}

      {/* Grafik Pemasukan vs Pengeluaran + Donut Kategori Induk */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card variant="analytics" className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-9 h-9 rounded-xl bg-accent-soft text-accent border border-accent/25 flex items-center justify-center shrink-0"
              >
                <BarChart3 className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <CardTitle>Pemasukan vs Pengeluaran</CardTitle>
                <CardDescription className="mt-0.5">
                  {filter.period === 'weekly'
                    ? 'Perbandingan harian (Senin–Minggu)'
                    : 'Perbandingan per minggu dalam bulan terpilih'}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-medium text-muted shrink-0">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-income" />
                Masuk
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-expense" />
                Keluar
              </span>
            </div>
          </CardHeader>

          {isLoading ? (
            <div className="h-[260px] rounded-xl bg-surface-elevated animate-pulse" />
          ) : (
            <IncomeExpenseChart
              points={cashflowData.points}
              currencyDisplay={currencyDisplay}
              height={260}
            />
          )}
        </Card>

        <Card variant="analytics" className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-9 h-9 rounded-xl bg-transfer-soft text-transfer border border-transfer/25 flex items-center justify-center shrink-0"
              >
                <PieChart className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <CardTitle>Pengeluaran Kategori Induk</CardTitle>
                <CardDescription className="mt-0.5">
                  Sub-kategori otomatis digulung ke kategori induknya.
                </CardDescription>
              </div>
            </div>
            <Badge variant="neutral" mono>
              {currencyDisplay}
            </Badge>
          </CardHeader>

          {isLoading ? (
            <div className="h-[240px] rounded-xl bg-surface-elevated animate-pulse" />
          ) : (
            <CategoryDonutChart
              items={parentBreakdown.items}
              totalAmount={parentBreakdown.totalAmount}
              currencyDisplay={currencyDisplay}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
