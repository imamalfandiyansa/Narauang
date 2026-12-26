import { Plus, ShieldCheck } from 'lucide-react';
import { Badge, Button, Card } from '../../components/ui';
import { formatCurrency } from '../../lib/currency';
import { formatDisplayDate } from '../../lib/date';
import type {
  AnalyticsCurrencyFilter,
  CalendarDaySummary,
  TransactionWithRelations,
} from '../../types';
import { TransactionList } from '../transactions/TransactionList';

export interface DayTransactionsPanelProps {
  selectedDate: string; // 'YYYY-MM-DD'
  transactions: TransactionWithRelations[];
  daySummary?: CalendarDaySummary;
  currencyFilter: AnalyticsCurrencyFilter;
  isLoading?: boolean;
  onAddTransaction?: (date: string) => void;
  onEditTransaction?: (tx: TransactionWithRelations) => void;
  onDeleteTransaction?: (tx: TransactionWithRelations) => void;
}

export function DayTransactionsPanel({
  selectedDate,
  transactions,
  daySummary,
  currencyFilter,
  isLoading = false,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
}: DayTransactionsPanelProps) {
  const displayCurrency = currencyFilter === 'USD' ? 'USD' : 'IDR';
  const income = daySummary?.income ?? 0;
  const expense = daySummary?.expense ?? 0;
  const net = daySummary?.net ?? 0;

  return (
    <Card variant="default" padding="md" className="space-y-4">
      {/* Header Tanggal Terpilih */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Rincian Tanggal
          </p>
          <h2 className="text-base font-bold text-primary font-numeric mt-0.5">
            {formatDisplayDate(selectedDate)}
          </h2>
          {daySummary?.isNoSpendDay && (
            <div className="mt-1.5">
              <Badge variant="streak">
                <ShieldCheck className="h-3 w-3" />
                No-Spend Day
              </Badge>
            </div>
          )}
        </div>

        {onAddTransaction && !isLoading && transactions.length > 0 && (
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => onAddTransaction(selectedDate)}
          >
            Catat
          </Button>
        )}
      </div>

      {/* Ringkasan Harian (mengikuti filter mata uang) */}
      <div className="grid grid-cols-3 gap-2">
        <div className="p-2.5 rounded-xl bg-surface-elevated border border-border-subtle min-w-0">
          <p className="text-[11px] font-medium text-muted">Masuk</p>
          <p className="text-xs sm:text-sm font-bold font-numeric text-income truncate mt-0.5">
            +{formatCurrency(income, displayCurrency, { compact: true })}
          </p>
        </div>

        <div className="p-2.5 rounded-xl bg-surface-elevated border border-border-subtle min-w-0">
          <p className="text-[11px] font-medium text-muted">Keluar</p>
          <p className="text-xs sm:text-sm font-bold font-numeric text-expense truncate mt-0.5">
            -{formatCurrency(expense, displayCurrency, { compact: true })}
          </p>
        </div>

        <div className="p-2.5 rounded-xl bg-surface-elevated border border-border-subtle min-w-0">
          <p className="text-[11px] font-medium text-muted">Bersih</p>
          <p
            className={[
              'text-xs sm:text-sm font-bold font-numeric truncate mt-0.5',
              net > 0
                ? 'text-income'
                : net < 0
                  ? 'text-expense'
                  : 'text-primary',
            ].join(' ')}
          >
            {formatCurrency(net, displayCurrency, {
              compact: true,
              showSign: true,
            })}
          </p>
        </div>
      </div>

      {/* Daftar Transaksi pada Tanggal Terpilih */}
      <TransactionList
        transactions={transactions}
        isLoading={isLoading}
        groupByDate={false}
        compact
        onEdit={onEditTransaction}
        onDelete={onDeleteTransaction}
        emptyTitle="Tidak ada transaksi"
        emptyDescription={
          daySummary?.isNoSpendDay
            ? 'Tanggal ini ditandai sebagai No-Spend Day. Pertahankan disiplin pengeluaranmu!'
            : `Belum ada transaksi (${
                currencyFilter === 'COMBINED_IDR'
                  ? 'semua mata uang'
                  : currencyFilter
              }) tercatat pada tanggal ini.`
        }
        emptyAction={
          onAddTransaction ? (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => onAddTransaction(selectedDate)}
            >
              Catat di Tanggal Ini
            </Button>
          ) : undefined
        }
      />
    </Card>
  );
}
