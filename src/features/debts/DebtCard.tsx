import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HandCoins,
  Pencil,
  Trash2,
  Wallet as WalletIcon,
} from 'lucide-react';
import { Badge, Button, Card } from '../../components/ui';
import { formatCurrency } from '../../lib/currency';
import { formatDisplayDate } from '../../lib/date';
import {
  getDebtProgressPercent,
  getDebtRemaining,
  getDueDateUrgency,
} from '../../services/debtService';
import type { Debt, DebtPayment, Wallet } from '../../types';

export interface DebtCardProps {
  debt: Debt;
  payments: DebtPayment[];
  walletMap: Map<string, Wallet>;
  onRecordPayment: (debt: Debt) => void;
  onEdit: (debt: Debt) => void;
  onDelete: (debt: Debt) => void;
  onDeletePayment: (payment: DebtPayment, debt: Debt) => void;
  isBusy?: boolean;
}

const STATUS_BADGE_MAP = {
  open: { label: 'Belum Lunas', variant: 'neutral' as const },
  partial: { label: 'Dicicil', variant: 'transfer' as const },
  paid: { label: 'Lunas', variant: 'income' as const },
};

export function DebtCard({
  debt,
  payments,
  walletMap,
  onRecordPayment,
  onEdit,
  onDelete,
  onDeletePayment,
  isBusy = false,
}: DebtCardProps) {
  const [isHistoryExpanded, setIsHistoryExpanded] = useState(false);

  const isReceivable = debt.type === 'receivable';
  const isPaid = debt.status === 'paid';
  const remaining = getDebtRemaining(debt);
  const progressPct = getDebtProgressPercent(debt);
  const dueUrgency = getDueDateUrgency(debt.due_date, debt.status);
  const statusInfo = STATUS_BADGE_MAP[debt.status];
  const linkedWallet = debt.wallet_id ? walletMap.get(debt.wallet_id) : null;

  const dueBadgeVariant =
    dueUrgency.kind === 'overdue'
      ? 'expense'
      : dueUrgency.kind === 'today' || dueUrgency.kind === 'soon'
        ? 'streak'
        : 'neutral';

  return (
    <Card
      variant={isPaid ? 'subtle' : 'default'}
      padding="md"
      className="space-y-3.5"
    >
      {/* Header: Nama, Tipe, Status & Sisa Nominal */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span
            className={[
              'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border mt-0.5',
              isPaid
                ? 'bg-income-soft text-income border-income/30'
                : isReceivable
                  ? 'bg-income-soft text-income border-income/35'
                  : 'bg-streak-soft text-streak border-streak/35',
            ].join(' ')}
            aria-hidden="true"
          >
            {isPaid ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : isReceivable ? (
              <ArrowUpRight className="h-4 w-4" />
            ) : (
              <ArrowDownLeft className="h-4 w-4" />
            )}
          </span>

          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-primary truncate">
              {debt.person_name}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              <Badge variant={isReceivable ? 'income' : 'streak'}>
                {isReceivable ? 'Piutang' : 'Hutang & PayLater'}
              </Badge>
              <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
              {debt.currency === 'USD' && (
                <Badge variant="transfer" mono>
                  USD
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Sisa Nominal Menonjol */}
        <div className="text-right shrink-0">
          <span className="block text-[11px] font-medium text-muted">
            {isPaid ? 'Total Lunas' : 'Sisa'}
          </span>
          <span
            className={[
              'text-base sm:text-lg font-extrabold font-numeric tracking-tight',
              isPaid
                ? 'text-income'
                : isReceivable
                  ? 'text-income'
                  : 'text-expense',
            ].join(' ')}
          >
            {formatCurrency(isPaid ? debt.total_amount : remaining, debt.currency)}
          </span>
        </div>
      </div>

      {/* Progress Bar Pembayaran */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-secondary font-medium font-numeric">
            Terbayar{' '}
            <span className="font-semibold text-primary">
              {formatCurrency(debt.paid_amount, debt.currency)}
            </span>{' '}
            / {formatCurrency(debt.total_amount, debt.currency)}
          </span>
          <span className="font-bold font-numeric text-primary">
            {progressPct}%
          </span>
        </div>
        <div
          className="h-2 w-full rounded-full bg-surface-elevated border border-border-subtle overflow-hidden"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progres pelunasan ${debt.person_name}`}
        >
          <div
            className={[
              'h-full rounded-full transition-all duration-300',
              isPaid || isReceivable ? 'bg-income' : 'bg-streak',
            ].join(' ')}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Info Tanggal, Jatuh Tempo, Dompet Terhubung & Catatan */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1 text-muted font-numeric">
          <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Dicatat {formatDisplayDate(debt.debt_date)}
        </span>

        {debt.due_date && (
          <Badge variant={dueBadgeVariant} className="font-numeric text-[11px]">
            <CalendarClock className="h-3 w-3 shrink-0" aria-hidden="true" />
            {dueUrgency.label}
          </Badge>
        )}

        {debt.affect_wallet && linkedWallet ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-secondary bg-surface-elevated border border-border-subtle rounded-full px-2 py-0.5">
            <WalletIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
            {linkedWallet.name}
          </span>
        ) : !debt.affect_wallet ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted bg-surface-elevated/70 border border-border-subtle rounded-full px-2 py-0.5">
            Saldo awal tidak diubah
          </span>
        ) : null}
      </div>

      {debt.note && (
        <p className="text-xs text-secondary leading-relaxed bg-surface-elevated/60 border border-border-subtle rounded-xl px-3 py-2">
          {debt.note}
        </p>
      )}

      {/* Riwayat Cicilan (Expandable) */}
      {payments.length > 0 && (
        <div className="rounded-xl border border-border-subtle bg-surface-elevated/45 overflow-hidden">
          <button
            type="button"
            onClick={() => setIsHistoryExpanded((prev) => !prev)}
            aria-expanded={isHistoryExpanded}
            className="w-full px-3 py-2 flex items-center justify-between gap-2 text-xs font-semibold text-secondary hover:text-primary transition-colors cursor-pointer"
          >
            <span className="font-numeric">
              Riwayat Cicilan ({payments.length})
            </span>
            {isHistoryExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          {isHistoryExpanded && (
            <div className="divide-y divide-border-subtle border-t border-border-subtle">
              {payments.map((payment) => {
                const paymentWallet = payment.wallet_id
                  ? walletMap.get(payment.wallet_id)
                  : null;
                return (
                  <div
                    key={payment.id}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-bold font-numeric text-primary">
                          {formatCurrency(payment.amount, debt.currency)}
                        </span>
                        <span className="text-[11px] font-numeric text-muted">
                          {formatDisplayDate(payment.payment_date)}
                        </span>
                        <span className="text-[11px] text-secondary">
                          · {paymentWallet ? paymentWallet.name : 'Tanpa ubah dompet'}
                        </span>
                      </div>
                      {payment.note && (
                        <p className="text-[11px] text-muted truncate mt-0.5">
                          {payment.note}
                        </p>
                      )}
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-expense hover:bg-expense-soft hover:text-expense shrink-0"
                      disabled={isBusy}
                      onClick={() => onDeletePayment(payment, debt)}
                      aria-label={`Hapus cicilan ${formatCurrency(payment.amount, debt.currency)}`}
                      title="Hapus cicilan ini"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tombol Aksi */}
      <div className="pt-2 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2">
        {!isPaid ? (
          <Button
            variant="primary"
            size="sm"
            leftIcon={<HandCoins className="h-3.5 w-3.5" />}
            disabled={isBusy}
            onClick={() => onRecordPayment(debt)}
          >
            Catat Bayar / Lunasi
          </Button>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-income">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Sudah lunas
          </span>
        )}

        <div className="flex items-center gap-1 ml-auto">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Pencil className="h-3.5 w-3.5" />}
            disabled={isBusy}
            onClick={() => onEdit(debt)}
          >
            Edit
          </Button>

          <Button
            variant="ghost"
            size="icon"
            disabled={isBusy}
            onClick={() => onDelete(debt)}
            aria-label={`Hapus catatan ${debt.person_name}`}
            title="Hapus catatan"
            className="text-expense hover:bg-expense-soft hover:text-expense"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
