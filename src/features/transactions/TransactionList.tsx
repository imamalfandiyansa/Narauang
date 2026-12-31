import { useMemo, type ReactNode } from 'react';
import { ArrowLeftRight, Pencil, ReceiptText, Repeat, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CategoryIcon } from '../../components/ui';
import { formatCurrency } from '../../lib/currency';
import { formatDisplayDate } from '../../lib/date';
import type { TransactionWithRelations } from '../../types';

export interface TransactionListProps {
  transactions: TransactionWithRelations[];
  isLoading?: boolean;
  groupByDate?: boolean;
  compact?: boolean;
  onEdit?: (tx: TransactionWithRelations) => void;
  onDelete?: (tx: TransactionWithRelations) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
}

function TransactionAmount({
  tx,
  compact,
}: {
  tx: TransactionWithRelations;
  compact: boolean;
}) {
  const sourceCurrency = tx.wallet?.currency ?? 'IDR';
  const destCurrency = tx.destination_wallet?.currency ?? sourceCurrency;
  const isTransfer = tx.type === 'transfer';
  const isCrossCurrency =
    isTransfer &&
    Boolean(tx.destination_wallet) &&
    sourceCurrency !== destCurrency;

  const sizeClass = compact ? 'text-xs sm:text-sm' : 'text-sm';

  if (isTransfer) {
    if (isCrossCurrency && tx.destination_amount !== null) {
      return (
        <div className="leading-tight text-right">
          <p className={`${sizeClass} font-bold font-numeric text-transfer`}>
            -{formatCurrency(tx.amount, sourceCurrency)}
          </p>
          <p className="text-[11px] font-semibold font-numeric text-income mt-0.5">
            +{formatCurrency(tx.destination_amount, destCurrency)}
          </p>
        </div>
      );
    }

    return (
      <p className={`${sizeClass} font-bold font-numeric text-transfer`}>
        ⇄ {formatCurrency(tx.amount, sourceCurrency)}
      </p>
    );
  }

  if (tx.type === 'income') {
    return (
      <p className={`${sizeClass} font-bold font-numeric text-income`}>
        +{formatCurrency(tx.amount, sourceCurrency)}
      </p>
    );
  }

  return (
    <p className={`${sizeClass} font-bold font-numeric text-expense`}>
      -{formatCurrency(tx.amount, sourceCurrency)}
    </p>
  );
}

function TransactionRow({
  tx,
  showDate,
  compact,
  onEdit,
  onDelete,
}: {
  tx: TransactionWithRelations;
  showDate: boolean;
  compact: boolean;
  onEdit?: (tx: TransactionWithRelations) => void;
  onDelete?: (tx: TransactionWithRelations) => void;
}) {
  const sourceCurrency = tx.wallet?.currency ?? 'IDR';
  const destCurrency = tx.destination_wallet?.currency ?? sourceCurrency;
  const isTransfer = tx.type === 'transfer';
  const isCrossCurrency =
    isTransfer &&
    Boolean(tx.destination_wallet) &&
    sourceCurrency !== destCurrency;

  const title = isTransfer
    ? `${tx.wallet?.name ?? 'Dompet'} → ${tx.destination_wallet?.name ?? 'Tujuan'}`
    : tx.category?.name ?? 'Tanpa Kategori';

  const parentLabel = !isTransfer ? tx.parent_category?.name : null;
  const isFromSubscription = Boolean(tx.subscriptionId || tx.subscription_id);

  // Tata letak 2 baris ergonomis untuk panel ringkas (seperti DayTransactionsPanel & Home)
  // agar nama kategori selalu terbaca utuh tanpa cepat terpotong
  if (compact) {
    return (
      <div className="px-3.5 py-3 hover:bg-surface-elevated/50 transition-colors space-y-1.5">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            {isTransfer ? (
              <span
                aria-hidden="true"
                className="w-8 h-8 rounded-lg bg-transfer-soft text-transfer border border-transfer/25 flex items-center justify-center shrink-0 mt-0.5"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </span>
            ) : (
              <CategoryIcon
                iconName={tx.category?.icon ?? 'tag'}
                color={tx.category?.color ?? '#647A6F'}
                size="sm"
                className="mt-0.5"
              />
            )}

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-primary leading-snug break-words">
                {title}
              </p>
              {parentLabel && (
                <p className="text-[11px] font-medium text-muted leading-tight mt-0.5 truncate">
                  {parentLabel}
                </p>
              )}
            </div>
          </div>

          <div className="shrink-0 text-right pt-0.5">
            <TransactionAmount tx={tx} compact />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pl-[42px]">
          <div className="flex items-center gap-1.5 text-xs text-muted min-w-0 flex-1 flex-wrap">
            {!isTransfer && (
              <span className="font-medium text-secondary truncate max-w-[130px]">
                {tx.wallet?.name ?? 'Dompet'}
              </span>
            )}
            {isCrossCurrency && (
              <Badge
                variant="transfer"
                mono
                className="px-1.5 py-0 text-[10px]"
              >
                {sourceCurrency}→{destCurrency}
              </Badge>
            )}
            {isFromSubscription && (
              <Badge
                variant="subscription"
                className="px-1.5 py-0 text-[10px]"
              >
                <Repeat className="h-2.5 w-2.5" aria-hidden="true" />
                Langganan
              </Badge>
            )}
            {!isTransfer && tx.note && <span aria-hidden="true">·</span>}
            {tx.note && <span className="truncate">{tx.note}</span>}
            {isTransfer && !tx.note && (
              <span className="truncate">Transfer antar dompet</span>
            )}
            {showDate && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-numeric shrink-0">
                  {formatDisplayDate(tx.transaction_date)}
                </span>
              </>
            )}
          </div>

          {(onEdit || onDelete) && (
            <div className="flex items-center gap-0.5 shrink-0">
              {onEdit && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => onEdit(tx)}
                  aria-label="Edit transaksi"
                  title="Edit transaksi"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              )}
              {onDelete && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-expense hover:bg-expense-soft hover:text-expense"
                  onClick={() => onDelete(tx)}
                  aria-label="Hapus transaksi"
                  title="Hapus transaksi"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start sm:items-center justify-between gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-3 hover:bg-surface-elevated/50 transition-colors">
      {/* Kiri: Ikon + Detail Transaksi */}
      <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
        {isTransfer ? (
          <span
            aria-hidden="true"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-transfer-soft text-transfer border border-transfer/25 flex items-center justify-center shrink-0"
          >
            <ArrowLeftRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>
        ) : (
          <CategoryIcon
            iconName={tx.category?.icon ?? 'tag'}
            color={tx.category?.color ?? '#647A6F'}
            size="md"
          />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <p className="text-sm font-semibold text-primary leading-snug break-words">
              {title}
            </p>
            {parentLabel && (
              <span className="text-[11px] font-medium text-muted truncate hidden sm:inline">
                · {parentLabel}
              </span>
            )}
            {isCrossCurrency && (
              <Badge
                variant="transfer"
                mono
                className="px-1.5 py-0 text-[10px]"
              >
                {sourceCurrency}→{destCurrency}
              </Badge>
            )}
            {isFromSubscription && (
              <Badge
                variant="subscription"
                className="px-1.5 py-0 text-[10px]"
              >
                <Repeat className="h-2.5 w-2.5" aria-hidden="true" />
                Langganan
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-muted mt-0.5 min-w-0">
            {!isTransfer && (
              <span className="font-medium text-secondary truncate max-w-[115px] sm:max-w-none">
                {tx.wallet?.name ?? 'Dompet'}
              </span>
            )}
            {!isTransfer && tx.note && <span aria-hidden="true">·</span>}
            {tx.note && <span className="truncate">{tx.note}</span>}
            {isTransfer && !tx.note && (
              <span className="truncate">Transfer antar dompet</span>
            )}
            {showDate && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-numeric shrink-0">
                  {formatDisplayDate(tx.transaction_date)}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Kanan: Nominal + Aksi Edit/Hapus */}
      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 sm:gap-2 shrink-0">
        <TransactionAmount tx={tx} compact={false} />

        {(onEdit || onDelete) && (
          <div className="flex items-center gap-0.5">
            {onEdit && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 sm:h-8 sm:w-8"
                onClick={() => onEdit(tx)}
                aria-label="Edit transaksi"
                title="Edit transaksi"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            )}
            {onDelete && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 sm:h-8 sm:w-8 text-expense hover:bg-expense-soft hover:text-expense"
                onClick={() => onDelete(tx)}
                aria-label="Hapus transaksi"
                title="Hapus transaksi"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function TransactionList({
  transactions,
  isLoading = false,
  groupByDate = true,
  compact = false,
  onEdit,
  onDelete,
  emptyTitle = 'Belum ada transaksi',
  emptyDescription = 'Catat pemasukan, pengeluaran, atau transfer pertamamu untuk mulai memantau arus kas.',
  emptyAction,
}: TransactionListProps) {
  const grouped = useMemo(() => {
    if (!groupByDate) return [];
    const map = new Map<string, TransactionWithRelations[]>();
    for (const tx of transactions) {
      const list = map.get(tx.transaction_date) ?? [];
      list.push(tx);
      map.set(tx.transaction_date, list);
    }
    return Array.from(map.entries());
  }, [transactions, groupByDate]);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="h-16 rounded-2xl bg-surface-elevated animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <Card variant="subtle" className="py-10 text-center">
        <div className="w-14 h-14 rounded-2xl bg-surface-elevated border border-border-subtle flex items-center justify-center text-muted mx-auto mb-3">
          <ReceiptText className="h-7 w-7" aria-hidden="true" />
        </div>
        <h3 className="text-base font-bold text-primary">{emptyTitle}</h3>
        <p className="text-sm text-secondary mt-1 max-w-sm mx-auto leading-relaxed">
          {emptyDescription}
        </p>
        {emptyAction && <div className="mt-4">{emptyAction}</div>}
      </Card>
    );
  }

  if (!groupByDate) {
    return (
      <Card variant="subtle" padding="none" className="overflow-hidden">
        <div className="divide-y divide-border-subtle">
          {transactions.map((tx) => (
            <TransactionRow
              key={tx.id}
              tx={tx}
              showDate={false}
              compact={compact}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {grouped.map(([date, dayItems]) => (
        <section key={date} className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-secondary font-numeric">
              {formatDisplayDate(date)}
            </h2>
            <span className="text-xs font-medium text-muted font-numeric">
              {dayItems.length} transaksi
            </span>
          </div>

          <Card variant="subtle" padding="none" className="overflow-hidden">
            <div className="divide-y divide-border-subtle">
              {dayItems.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  tx={tx}
                  showDate={false}
                  compact={compact}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </div>
          </Card>
        </section>
      ))}
    </div>
  );
}
