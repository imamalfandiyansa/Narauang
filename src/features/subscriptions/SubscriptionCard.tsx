import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Lock,
  Pause,
  Pencil,
  Play,
  Repeat,
  Tag,
  Trash2,
  Wallet as WalletIcon,
} from 'lucide-react';
import { Badge, Button, Card, CategoryIcon } from '../../components/ui';
import { formatCurrency } from '../../lib/currency';
import {
  formatCompactDate,
  formatDisplayDate,
  getTodayDateString,
} from '../../lib/date';
import {
  BILLING_CYCLE_LABELS,
  BILLING_CYCLE_SUFFIXES,
  getSubscriptionPaymentLock,
  getSubscriptionUrgency,
  toMonthlyEquivalent,
} from '../../services/subscriptionService';
import type { Category, Subscription, Wallet } from '../../types';

export interface SubscriptionCardProps {
  subscription: Subscription;
  walletMap: Map<string, Wallet>;
  categoryMap: Map<string, Category>;
  onRecordPayment: (subscription: Subscription) => void;
  onToggleStatus: (subscription: Subscription) => void;
  onEdit: (subscription: Subscription) => void;
  onDelete: (subscription: Subscription) => void;
  isBusy?: boolean;
}

export function SubscriptionCard({
  subscription,
  walletMap,
  categoryMap,
  onRecordPayment,
  onToggleStatus,
  onEdit,
  onDelete,
  isBusy = false,
}: SubscriptionCardProps) {
  const isPaused = subscription.status === 'paused';
  const today = getTodayDateString();
  const paymentLock = getSubscriptionPaymentLock(subscription, today);
  const urgency = getSubscriptionUrgency(subscription, today);
  const linkedWallet = subscription.wallet_id
    ? (walletMap.get(subscription.wallet_id) ?? null)
    : null;
  const isWalletMissingOrArchived = Boolean(
    subscription.wallet_id && (!linkedWallet || linkedWallet.is_archived),
  );
  const category = subscription.category_id
    ? (categoryMap.get(subscription.category_id) ?? null)
    : null;
  const parentCategory = category?.parent_id
    ? (categoryMap.get(category.parent_id) ?? null)
    : null;

  const urgencyBadgeVariant =
    urgency.kind === 'paused'
      ? 'neutral'
      : urgency.kind === 'paid'
        ? 'income'
        : urgency.kind === 'overdue'
          ? 'expense'
          : urgency.kind === 'today' || urgency.kind === 'soon'
            ? 'streak'
            : 'subscription';

  const unlockShortLabel = formatCompactDate(paymentLock.unlockDate, today);
  const lockedTooltip = `Periode saat ini sudah lunas. Pembayaran periode berikutnya baru dibuka pada ${formatDisplayDate(paymentLock.unlockDate)} setelah tenggat saat ini (${formatDisplayDate(paymentLock.prevDueDate)}) berakhir.`;

  const monthlyEquivalent =
    subscription.billing_cycle !== 'monthly'
      ? toMonthlyEquivalent(subscription.amount, subscription.billing_cycle)
      : null;

  return (
    <Card
      variant={isPaused ? 'subtle' : 'default'}
      padding="md"
      className={[
        'space-y-3.5 transition-opacity',
        isPaused ? 'opacity-85' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* Header: Ikon, Nama Layanan, Badge Status/Countdown & Nominal + Siklus */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          {category ? (
            <CategoryIcon
              iconName={category.icon}
              color={category.color}
              size="md"
              className="mt-0.5 shrink-0"
            />
          ) : (
            <span
              className={[
                'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border mt-0.5',
                isPaused
                  ? 'bg-surface-elevated text-muted border-border-subtle'
                  : 'bg-subscription-soft text-subscription border-subscription/35',
              ].join(' ')}
              aria-hidden="true"
            >
              <Repeat className="h-4 w-4" />
            </span>
          )}

          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-primary truncate">
              {subscription.name}
            </h3>

            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              <Badge variant={urgencyBadgeVariant} className="font-numeric">
                {urgency.kind === 'overdue' && (
                  <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                )}
                {urgency.kind === 'paid' && (
                  <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                )}
                {urgency.kind !== 'paused' &&
                  urgency.kind !== 'overdue' &&
                  urgency.kind !== 'paid' && (
                    <CalendarClock
                      className="h-3 w-3 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                {urgency.label}
              </Badge>

              <Badge variant="neutral">
                {BILLING_CYCLE_LABELS[subscription.billing_cycle]}
              </Badge>

              <Badge
                variant={subscription.currency === 'USD' ? 'transfer' : 'accent'}
                mono
              >
                {subscription.currency}
              </Badge>
            </div>
          </div>
        </div>

        {/* Nominal + Mata Uang + Siklus */}
        <div className="text-right shrink-0">
          <div className="flex items-baseline justify-end gap-0.5">
            <span
              className={[
                'text-base sm:text-lg font-extrabold font-numeric tracking-tight',
                isPaused ? 'text-secondary' : 'text-primary',
              ].join(' ')}
            >
              {formatCurrency(subscription.amount, subscription.currency)}
            </span>
          </div>
          <span className="block text-[11px] font-semibold text-muted">
            {BILLING_CYCLE_SUFFIXES[subscription.billing_cycle]}
          </span>
          {monthlyEquivalent !== null && (
            <span className="block text-[10px] font-medium font-numeric text-muted mt-0.5">
              ≈{' '}
              {formatCurrency(
                subscription.currency === 'IDR'
                  ? Math.round(monthlyEquivalent)
                  : monthlyEquivalent,
                subscription.currency,
              )}
              /bln
            </span>
          )}
        </div>
      </div>

      {/* Metadata: Tanggal Tagih Berikutnya, Dompet Default, Kategori */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 text-secondary font-medium font-numeric bg-surface-elevated/80 border border-border-subtle rounded-full px-2.5 py-0.5">
          <Repeat
            className={[
              'h-3 w-3 shrink-0',
              isPaused || paymentLock.isLocked
                ? 'text-muted'
                : 'text-subscription',
            ].join(' ')}
            aria-hidden="true"
          />
          <span>
            Tagih: {formatDisplayDate(subscription.next_billing_date)}
          </span>
        </span>

        {linkedWallet && !linkedWallet.is_archived ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-secondary bg-surface-elevated/80 border border-border-subtle rounded-full px-2.5 py-0.5">
            <WalletIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[140px]">{linkedWallet.name}</span>
          </span>
        ) : isWalletMissingOrArchived ? (
          <span
            title="Dompet default sudah dihapus atau diarsipkan. Pilih dompet aktif saat mencatat bayar."
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-streak bg-streak-soft border border-streak/35 rounded-full px-2.5 py-0.5"
          >
            <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>
              {linkedWallet
                ? `${linkedWallet.name} (Arsip)`
                : 'Dompet default dihapus'}
            </span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted bg-surface-elevated/60 border border-border-subtle rounded-full px-2.5 py-0.5">
            <WalletIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>Belum atur dompet</span>
          </span>
        )}

        {category && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-secondary bg-surface-elevated/80 border border-border-subtle rounded-full px-2.5 py-0.5">
            <Tag className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[160px]">
              {parentCategory
                ? `${parentCategory.name} · ${category.name}`
                : category.name}
            </span>
          </span>
        )}
      </div>

      {/* Catatan Opsional */}
      {subscription.note && (
        <p className="text-xs text-secondary leading-relaxed bg-surface-elevated/60 border border-border-subtle rounded-xl px-3 py-2">
          {subscription.note}
        </p>
      )}

      {/* Tombol Aksi */}
      <div className="pt-2.5 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2">
        {!isPaused ? (
          paymentLock.isLocked ? (
            <span className="inline-flex" title={lockedTooltip}>
              <button
                type="button"
                disabled
                aria-label={`Lunas, pembayaran periode berikutnya dibuka pada ${formatDisplayDate(paymentLock.unlockDate)}`}
                className="h-9 px-3 text-xs gap-1.5 rounded-xl inline-flex items-center justify-center font-semibold font-numeric select-none cursor-not-allowed bg-surface-elevated text-secondary border border-border-subtle opacity-80"
              >
                <Lock className="h-3.5 w-3.5 text-muted shrink-0" aria-hidden="true" />
                <span>Lunas · Buka {unlockShortLabel}</span>
              </button>
            </span>
          ) : (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
              disabled={isBusy}
              onClick={() => onRecordPayment(subscription)}
            >
              Catat Bayar
            </Button>
          )
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            Tagihan dijeda sementara
          </span>
        )}

        <div className="flex flex-wrap items-center gap-1 ml-auto">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={
              isPaused ? (
                <Play className="h-3.5 w-3.5" />
              ) : (
                <Pause className="h-3.5 w-3.5" />
              )
            }
            disabled={isBusy}
            onClick={() => onToggleStatus(subscription)}
          >
            {isPaused ? 'Aktifkan' : 'Jeda'}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Pencil className="h-3.5 w-3.5" />}
            disabled={isBusy}
            onClick={() => onEdit(subscription)}
          >
            Edit
          </Button>

          <Button
            variant="ghost"
            size="icon"
            disabled={isBusy}
            onClick={() => onDelete(subscription)}
            aria-label={`Hapus langganan ${subscription.name}`}
            title="Hapus langganan"
            className="text-expense hover:bg-expense-soft hover:text-expense"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
