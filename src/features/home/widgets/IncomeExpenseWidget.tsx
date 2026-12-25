import { useMemo, useState } from 'react';
import { ArrowRight, BarChart3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle } from '../../../components/ui';
import { getTodayDateString } from '../../../lib/date';
import {
  buildIncomeExpenseChartData,
  getAnalyticsDisplayCurrency,
} from '../../../services/analyticsService';
import type {
  AnalyticsFilter,
  TransactionWithRelations,
  Wallet,
} from '../../../types';
import { AnalyticsFilterBar } from '../../analytics/AnalyticsFilterBar';
import { IncomeExpenseChart } from '../../analytics/IncomeExpenseChart';

export interface IncomeExpenseWidgetProps {
  transactions: TransactionWithRelations[];
  wallets: Wallet[];
  usdToIdrRate: number;
}

export function IncomeExpenseWidget({
  transactions,
  wallets,
  usdToIdrRate,
}: IncomeExpenseWidgetProps) {
  const [filter, setFilter] = useState<AnalyticsFilter>({
    currency: 'IDR',
    walletId: 'ALL',
    period: 'monthly',
    referenceDate: getTodayDateString(),
  });

  const data = useMemo(
    () => buildIncomeExpenseChartData(transactions, filter, usdToIdrRate),
    [transactions, filter, usdToIdrRate],
  );

  const currencyDisplay = getAnalyticsDisplayCurrency(filter.currency);

  return (
    <Card variant="analytics" className="space-y-4">
      <CardHeader className="mb-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className="w-8 h-8 rounded-xl bg-accent-soft text-accent border border-accent/25 flex items-center justify-center shrink-0"
          >
            <BarChart3 className="h-4 w-4" />
          </span>
          <CardTitle className="truncate">Pemasukan vs Pengeluaran</CardTitle>
        </div>
        <Link
          to="/profile?tab=analytics"
          className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline shrink-0"
        >
          <span>Analitik</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>

      <AnalyticsFilterBar
        filter={filter}
        wallets={wallets}
        usdToIdrRate={usdToIdrRate}
        onChange={setFilter}
        compact
        showPeriodToggle
      />

      <IncomeExpenseChart
        points={data.points}
        currencyDisplay={currencyDisplay}
        height={220}
      />
    </Card>
  );
}
