import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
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
    <Card variant="default" className="space-y-4">
      <CardHeader className="mb-0">
        <CardTitle>Pemasukan vs Pengeluaran</CardTitle>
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
