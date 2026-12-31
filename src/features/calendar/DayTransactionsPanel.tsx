import {
  ArrowRight,
  CalendarClock,
  HandCoins,
  Plus,
  Repeat,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card } from '../../components/ui';
import { formatCurrency } from '../../lib/currency';
import { formatDisplayDate, getTodayDateString } from '../../lib/date';
import { getDebtRemaining } from '../../services/debtService';
import {
  BILLING_CYCLE_LABELS,
  BILLING_CYCLE_SHORT_SUFFIXES,
} from '../../services/subscriptionService';
import type {
  AnalyticsCurrencyFilter,
  CalendarDaySummary,
  CalendarDebtEvent,
  Subscription,
  TransactionWithRelations,
} from '../../types';
import { TransactionList } from '../transactions/TransactionList';

export interface DayTransactionsPanelProps {
  selectedDate: string; // 'YYYY-MM-DD'
  transactions: TransactionWithRelations[];
  debtEvents?: CalendarDebtEvent[];
  subscriptionEvents?: Subscription[];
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
  debtEvents = [],
  subscriptionEvents = [],
  daySummary,
  currencyFilter,
  isLoading = false,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
}: DayTransactionsPanelProps) {
  const displayCurrency = currencyFilter === 'USD' ? 'USD' : 'IDR';
  const today = getTodayDateString();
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

      {/* Blok Ringkas Jadwal Langganan Aktif di Tanggal Terpilih */}
      {subscriptionEvents.length > 0 && (
        <div className="rounded-xl bg-subscription-soft/60 border border-subscription/35 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Repeat
                className="h-4 w-4 text-subscription shrink-0"
                aria-hidden="true"
              />
              <h3 className="text-xs font-bold text-primary truncate">
                Jadwal Langganan di Tanggal Ini
              </h3>
            </div>
            <Link
              to="/transactions?tab=subscriptions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline shrink-0"
            >
              <span>Kelola</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          <div className="space-y-2">
            {subscriptionEvents.map((sub) => {
              const isOverdue = selectedDate < today;
              const isDueToday = selectedDate === today;

              return (
                <div
                  key={sub.id}
                  className="rounded-lg bg-surface border border-border-subtle px-3 py-2 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-primary truncate">
                      {sub.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-1 mt-1">
                      <Badge
                        variant="subscription"
                        className="text-[10px] px-2 py-0"
                      >
                        <Repeat className="h-2.5 w-2.5" aria-hidden="true" />
                        {BILLING_CYCLE_LABELS[sub.billing_cycle]}
                      </Badge>
                      {sub.currency === 'USD' && (
                        <Badge
                          variant="transfer"
                          mono
                          className="text-[10px] px-1.5 py-0"
                        >
                          USD
                        </Badge>
                      )}
                      {isOverdue && (
                        <Badge
                          variant="expense"
                          className="text-[10px] px-2 py-0"
                        >
                          Terlewat
                        </Badge>
                      )}
                      {isDueToday && (
                        <Badge
                          variant="streak"
                          className="text-[10px] px-2 py-0"
                        >
                          Hari ini
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="block text-xs font-bold font-numeric text-primary">
                      {formatCurrency(sub.amount, sub.currency)}
                    </span>
                    <span className="block text-[10px] font-medium text-muted">
                      {BILLING_CYCLE_SHORT_SUFFIXES[sub.billing_cycle]}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Blok Ringkas Hutang & Piutang di Tanggal Terpilih */}
      {debtEvents.length > 0 && (
        <div className="rounded-xl bg-debt-soft/60 border border-debt/35 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <HandCoins
                className="h-4 w-4 text-debt shrink-0"
                aria-hidden="true"
              />
              <h3 className="text-xs font-bold text-primary truncate">
                Hutang &amp; Piutang di Tanggal Ini
              </h3>
            </div>
            <Link
              to="/wallets?tab=debts"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline shrink-0"
            >
              <span>Kelola</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          <div className="space-y-2">
            {debtEvents.map((event) => {
              const { debt, isRecordedDate, isDueDate } = event;
              const remaining = getDebtRemaining(debt);
              const isPaid = debt.status === 'paid';
              const isDueUrgent = isDueDate && !isPaid && selectedDate <= today;

              return (
                <div
                  key={debt.id}
                  className="rounded-lg bg-surface border border-border-subtle px-3 py-2 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-primary truncate">
                      {debt.person_name}
                    </p>
                    <div className="flex flex-wrap items-center gap-1 mt-1">
                      <Badge
                        variant={
                          debt.type === 'receivable' ? 'income' : 'streak'
                        }
                        className="text-[10px] px-2 py-0"
                      >
                        {debt.type === 'receivable'
                          ? 'Piutang'
                          : 'Hutang / PayLater'}
                      </Badge>
                      {isDueDate && (
                        <Badge
                          variant={isDueUrgent ? 'expense' : 'debt'}
                          className="text-[10px] px-2 py-0"
                        >
                          <CalendarClock className="h-2.5 w-2.5" />
                          Jatuh Tempo
                        </Badge>
                      )}
                      {isRecordedDate && (
                        <Badge
                          variant="neutral"
                          className="text-[10px] px-2 py-0"
                        >
                          Dicatat
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="block text-[10px] font-medium text-muted">
                      {isPaid ? 'Lunas' : 'Sisa'}
                    </span>
                    <span
                      className={[
                        'text-xs font-bold font-numeric',
                        isPaid
                          ? 'text-income'
                          : debt.type === 'receivable'
                            ? 'text-income'
                            : 'text-expense',
                      ].join(' ')}
                    >
                      {formatCurrency(
                        isPaid ? debt.total_amount : remaining,
                        debt.currency,
                      )}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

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
