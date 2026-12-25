import { BarChart3 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency } from '../../lib/currency';
import type { CashflowChartPoint, CurrencyCode } from '../../types';

export interface IncomeExpenseChartProps {
  points: CashflowChartPoint[];
  currencyDisplay: CurrencyCode;
  height?: number;
}

interface CustomTooltipPayloadItem {
  dataKey?: string;
  value?: number;
}

function CashflowTooltip({
  active,
  payload,
  label,
  currencyDisplay,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
  currencyDisplay: CurrencyCode;
}) {
  if (!active || !payload || payload.length === 0) return null;

  const incomeItem = payload.find((p) => p.dataKey === 'income');
  const expenseItem = payload.find((p) => p.dataKey === 'expense');
  const incomeVal = Number(incomeItem?.value ?? 0);
  const expenseVal = Number(expenseItem?.value ?? 0);

  return (
    <div className="bg-surface text-primary border-[1.5px] border-border-strong shadow-[var(--shadow-neo)] rounded-xl px-3 py-2 text-xs space-y-1">
      <p className="font-bold text-primary">{label}</p>
      <div className="flex items-center justify-between gap-4">
        <span className="inline-flex items-center gap-1.5 text-secondary">
          <span className="w-2 h-2 rounded-full bg-income" />
          Pemasukan
        </span>
        <span className="font-bold font-numeric text-income">
          +{formatCurrency(incomeVal, currencyDisplay)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="inline-flex items-center gap-1.5 text-secondary">
          <span className="w-2 h-2 rounded-full bg-expense" />
          Pengeluaran
        </span>
        <span className="font-bold font-numeric text-expense">
          -{formatCurrency(expenseVal, currencyDisplay)}
        </span>
      </div>
    </div>
  );
}

export function IncomeExpenseChart({
  points,
  currencyDisplay,
  height = 240,
}: IncomeExpenseChartProps) {
  const hasAnyData = points.some((p) => p.income > 0 || p.expense > 0);

  if (!hasAnyData) {
    return (
      <div
        className="flex flex-col items-center justify-center text-center py-8 px-4 rounded-xl bg-surface-elevated/60 border border-border-subtle"
        style={{ minHeight: height }}
      >
        <div className="w-11 h-11 rounded-2xl bg-surface border border-border-subtle flex items-center justify-center text-muted mb-2.5">
          <BarChart3 className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="text-sm font-bold text-primary">
          Belum ada data arus kas
        </p>
        <p className="text-xs text-muted mt-1 max-w-xs">
          Tidak ada pemasukan atau pengeluaran yang cocok dengan filter periode,
          mata uang, dan dompet ini.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={points}
          margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
          barGap={4}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--border-subtle)"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={58}
            tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
            tickFormatter={(val: number) =>
              val === 0
                ? '0'
                : formatCurrency(val, currencyDisplay, { compact: true })
            }
          />
          <Tooltip
            cursor={{ fill: 'var(--bg-surface-elevated)', opacity: 0.6 }}
            content={<CashflowTooltip currencyDisplay={currencyDisplay} />}
          />
          <Bar
            dataKey="income"
            name="Pemasukan"
            fill="var(--semantic-income)"
            radius={[6, 6, 0, 0]}
            maxBarSize={26}
          />
          <Bar
            dataKey="expense"
            name="Pengeluaran"
            fill="var(--semantic-expense)"
            radius={[6, 6, 0, 0]}
            maxBarSize={26}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
