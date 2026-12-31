import { useMemo } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  HandCoins,
  Repeat,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Card,
  CardHeader,
  CardTitle,
  type BadgeVariant,
} from '../../../components/ui';
import { formatCurrency } from '../../../lib/currency';
import {
  formatCompactDate,
  getTodayDateString,
  parseLocalDate,
} from '../../../lib/date';
import { getDebtRemaining } from '../../../services/debtService';
import {
  BILLING_CYCLE_LABELS,
  BILLING_CYCLE_SHORT_SUFFIXES,
  DEFAULT_SUBSCRIPTION_REMINDER_DAYS,
  getSubscriptionUrgency,
} from '../../../services/subscriptionService';
import type {
  CurrencyCode,
  Debt,
  DebtType,
  Subscription,
  SubscriptionBillingCycle,
} from '../../../types';

const MAX_VISIBLE_ITEMS = 5;

export type UpcomingBillsMode =
  | 'empty'
  | 'only_subscriptions'
  | 'only_debts'
  | 'both';

export type UpcomingBillCountdownKind =
  | 'paid'
  | 'overdue'
  | 'today'
  | 'soon'
  | 'upcoming';

export interface UpcomingBillItem {
  id: string;
  kind: 'subscription' | 'debt';
  date: string; // 'YYYY-MM-DD'
  title: string;
  amount: number;
  currency: CurrencyCode;
  to: string;
  countdownKind: UpcomingBillCountdownKind;
  countdownLabel: string;
  billingCycle?: SubscriptionBillingCycle;
  debtType?: DebtType;
  isPartialDebt?: boolean;
}

export interface UpcomingBillsModel {
  mode: UpcomingBillsMode;
  items: UpcomingBillItem[];
  visibleItems: UpcomingBillItem[];
  subscriptionCount: number;
  debtCount: number;
  totalCount: number;
}

function getDebtCountdown(
  dueDate: string,
  today: string,
): { kind: UpcomingBillCountdownKind; label: string } {
  const dueMs = parseLocalDate(dueDate).getTime();
  const todayMs = parseLocalDate(today).getTime();
  const daysDiff = Math.round((dueMs - todayMs) / 86_400_000);

  if (daysDiff < 0) {
    return {
      kind: 'overdue',
      label: `Terlewat ${Math.abs(daysDiff)} hari`,
    };
  }
  if (daysDiff === 0) {
    return {
      kind: 'today',
      label: 'Hari ini',
    };
  }
  if (daysDiff <= DEFAULT_SUBSCRIPTION_REMINDER_DAYS) {
    return {
      kind: 'soon',
      label: `${daysDiff} hari lagi`,
    };
  }
  return {
    kind: 'upcoming',
    label: `${daysDiff} hari lagi`,
  };
}

/**
 * Menyusun model data adaptif untuk widget "Tagihan & Jatuh Tempo":
 * - Langganan berstatus `active` diurutkan berdasarkan `next_billing_date` terdekat.
 * - Hutang & Piutang belum lunas (`status !== 'paid'`) yang memiliki `due_date`
 *   diurutkan berdasarkan `due_date` terdekat.
 */
export function buildUpcomingBillsModel(
  subscriptions: Subscription[],
  debts: Debt[],
  today: string = getTodayDateString(),
): UpcomingBillsModel {
  const subscriptionItems: UpcomingBillItem[] = subscriptions
    .filter((sub) => sub.status === 'active' && Boolean(sub.next_billing_date))
    .map((sub) => {
      const urgency = getSubscriptionUrgency(sub, today);
      const countdownKind: UpcomingBillCountdownKind =
        urgency.kind === 'paused' ? 'upcoming' : urgency.kind;

      return {
        id: `sub-${sub.id}`,
        kind: 'subscription',
        date: sub.next_billing_date,
        title: sub.name,
        amount: sub.amount,
        currency: sub.currency,
        to: '/transactions?tab=subscriptions',
        countdownKind,
        countdownLabel: urgency.label,
        billingCycle: sub.billing_cycle,
      };
    });

  const debtItems: UpcomingBillItem[] = debts
    .filter((debt) => debt.status !== 'paid' && Boolean(debt.due_date))
    .map((debt) => {
      const dueDate = debt.due_date as string;
      const countdown = getDebtCountdown(dueDate, today);

      return {
        id: `debt-${debt.id}`,
        kind: 'debt',
        date: dueDate,
        title: debt.person_name,
        amount: getDebtRemaining(debt),
        currency: debt.currency,
        to: '/wallets?tab=debts',
        countdownKind: countdown.kind,
        countdownLabel: countdown.label,
        debtType: debt.type,
        isPartialDebt: debt.paid_amount > 0,
      };
    });

  const hasSubs = subscriptionItems.length > 0;
  const hasDebts = debtItems.length > 0;

  const mode: UpcomingBillsMode =
    hasSubs && hasDebts
      ? 'both'
      : hasSubs
        ? 'only_subscriptions'
        : hasDebts
          ? 'only_debts'
          : 'empty';

  const combined = [...subscriptionItems, ...debtItems].sort((a, b) => {
    const dateCmp = a.date.localeCompare(b.date);
    if (dateCmp !== 0) return dateCmp;

    // Dahulukan item yang masih butuh perhatian dibanding yang sudah lunas periode ini
    const aPaid = a.countdownKind === 'paid' ? 1 : 0;
    const bPaid = b.countdownKind === 'paid' ? 1 : 0;
    if (aPaid !== bPaid) return aPaid - bPaid;

    return a.title.localeCompare(b.title, 'id');
  });

  return {
    mode,
    items: combined,
    visibleItems: combined.slice(0, MAX_VISIBLE_ITEMS),
    subscriptionCount: subscriptionItems.length,
    debtCount: debtItems.length,
    totalCount: combined.length,
  };
}

function getCountdownBadgeVariant(kind: UpcomingBillCountdownKind): BadgeVariant {
  switch (kind) {
    case 'overdue':
      return 'expense';
    case 'today':
    case 'soon':
      return 'streak';
    case 'paid':
      return 'income';
    default:
      return 'neutral';
  }
}

export interface UpcomingBillsWidgetProps {
  subscriptions: Subscription[];
  debts: Debt[];
}

export function UpcomingBillsWidget({
  subscriptions,
  debts,
}: UpcomingBillsWidgetProps) {
  const today = getTodayDateString();

  const model = useMemo(
    () => buildUpcomingBillsModel(subscriptions, debts, today),
    [subscriptions, debts, today],
  );

  const headerSubtitle = useMemo(() => {
    switch (model.mode) {
      case 'only_subscriptions':
        return `${model.subscriptionCount} langganan aktif`;
      case 'only_debts':
        return `${model.debtCount} jatuh tempo belum lunas`;
      case 'both':
        return `${model.subscriptionCount} langganan · ${model.debtCount} hutang/piutang`;
      default:
        return null;
    }
  }, [model.mode, model.subscriptionCount, model.debtCount]);

  return (
    <Card variant="default" className="space-y-3.5">
      <CardHeader className="mb-0 flex-wrap gap-y-1.5">
        <div className="min-w-0">
          <CardTitle>Tagihan &amp; Jatuh Tempo</CardTitle>
          {headerSubtitle && (
            <p className="text-xs text-muted font-numeric mt-0.5">
              {headerSubtitle}
            </p>
          )}
        </div>

        {model.mode === 'only_subscriptions' && (
          <Link
            to="/transactions?tab=subscriptions"
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline shrink-0"
          >
            <span>Kelola Langganan</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}

        {model.mode === 'only_debts' && (
          <Link
            to="/wallets?tab=debts"
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline shrink-0"
          >
            <span>Kelola Hutang &amp; Piutang</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </CardHeader>

      {model.mode === 'empty' ? (
        <div className="rounded-xl bg-surface-elevated/60 border border-border-subtle px-4 py-6 text-center">
          <div className="w-10 h-10 rounded-xl bg-surface border border-border-subtle text-muted flex items-center justify-center mx-auto mb-2.5">
            <CalendarClock className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-bold text-primary">
            Belum ada tagihan atau jatuh tempo
          </p>
          <p className="text-xs text-secondary mt-1 max-w-xs mx-auto leading-relaxed">
            Jadwal langganan aktif dan hutang/piutang bertanggal jatuh tempo
            akan tampil otomatis di sini.
          </p>
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
            <Link
              to="/transactions?tab=subscriptions"
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold bg-surface text-primary neo-interactive"
            >
              <Repeat
                className="h-3.5 w-3.5 text-subscription shrink-0"
                aria-hidden="true"
              />
              <span>Langganan</span>
            </Link>
            <Link
              to="/wallets?tab=debts"
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold bg-surface text-primary neo-interactive"
            >
              <HandCoins
                className="h-3.5 w-3.5 text-debt shrink-0"
                aria-hidden="true"
              />
              <span>Hutang &amp; Piutang</span>
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            {model.visibleItems.map((item) => {
              const isSubscription = item.kind === 'subscription';
              const isReceivable =
                item.kind === 'debt' && item.debtType === 'receivable';
              const countdownVariant = getCountdownBadgeVariant(
                item.countdownKind,
              );
              const compactDate = formatCompactDate(item.date, today);

              return (
                <Link
                  key={item.id}
                  to={item.to}
                  className="group flex items-center justify-between gap-2.5 rounded-xl bg-surface-elevated/70 border border-border-subtle px-3 py-2.5 hover:bg-surface-elevated hover:border-border-strong transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span
                      className={[
                        'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border',
                        isSubscription
                          ? 'bg-subscription-soft text-subscription border-subscription/30'
                          : isReceivable
                            ? 'bg-income-soft text-income border-income/30'
                            : 'bg-debt-soft text-debt border-debt/30',
                      ].join(' ')}
                      aria-hidden="true"
                    >
                      {isSubscription ? (
                        <Repeat className="h-4 w-4" />
                      ) : (
                        <HandCoins className="h-4 w-4" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-bold text-primary truncate">
                        {item.title}
                      </p>

                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        {isSubscription ? (
                          model.mode === 'both' ? (
                            <Badge
                              variant="subscription"
                              className="text-[10px] px-2 py-0"
                            >
                              Langganan
                            </Badge>
                          ) : (
                            item.billingCycle && (
                              <Badge
                                variant="subscription"
                                className="text-[10px] px-2 py-0"
                              >
                                {BILLING_CYCLE_LABELS[item.billingCycle]}
                              </Badge>
                            )
                          )
                        ) : (
                          <Badge
                            variant={isReceivable ? 'income' : 'streak'}
                            className="text-[10px] px-2 py-0"
                          >
                            {isReceivable ? 'Piutang' : 'Hutang / PayLater'}
                          </Badge>
                        )}

                        <Badge
                          variant={countdownVariant}
                          className="text-[10px] px-2 py-0 font-numeric"
                        >
                          {item.countdownKind === 'overdue' && (
                            <AlertCircle
                              className="h-2.5 w-2.5 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          {item.countdownKind === 'paid' && (
                            <CheckCircle2
                              className="h-2.5 w-2.5 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          {(item.countdownKind === 'today' ||
                            item.countdownKind === 'soon') && (
                            <CalendarClock
                              className="h-2.5 w-2.5 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span>{item.countdownLabel}</span>
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="text-right">
                      <div className="flex items-baseline justify-end gap-1">
                        <span
                          className={[
                            'text-xs sm:text-sm font-bold font-numeric',
                            isReceivable ? 'text-income' : 'text-primary',
                          ].join(' ')}
                        >
                          {formatCurrency(item.amount, item.currency)}
                        </span>
                        <span className="text-[10px] font-mono font-semibold text-muted uppercase">
                          {item.currency}
                        </span>
                      </div>

                      <span className="block text-[10px] sm:text-[11px] font-medium font-numeric text-muted mt-0.5">
                        {isSubscription && item.billingCycle
                          ? `${compactDate} · ${BILLING_CYCLE_SHORT_SUFFIXES[item.billingCycle]}`
                          : item.isPartialDebt
                            ? `Sisa · ${compactDate}`
                            : compactDate}
                      </span>
                    </div>

                    <ChevronRight
                      className="h-4 w-4 text-muted group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Footer Adaptif: Tombol Pintas & Info Jumlah Jadwal */}
          {(model.mode === 'both' || model.totalCount > MAX_VISIBLE_ITEMS) && (
            <div className="pt-2.5 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2">
              {model.totalCount > MAX_VISIBLE_ITEMS && (
                <span className="text-[11px] font-medium font-numeric text-muted">
                  Menampilkan {MAX_VISIBLE_ITEMS} dari {model.totalCount} jadwal
                </span>
              )}

              {model.mode === 'both' && (
                <div className="flex flex-wrap items-center gap-2 ml-auto">
                  <Link
                    to="/transactions?tab=subscriptions"
                    className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-surface text-primary neo-interactive"
                  >
                    <Repeat
                      className="h-3.5 w-3.5 text-subscription shrink-0"
                      aria-hidden="true"
                    />
                    <span>Langganan</span>
                  </Link>
                  <Link
                    to="/wallets?tab=debts"
                    className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-surface text-primary neo-interactive"
                  >
                    <HandCoins
                      className="h-3.5 w-3.5 text-debt shrink-0"
                      aria-hidden="true"
                    />
                    <span>Hutang &amp; Piutang</span>
                  </Link>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </Card>
  );
}
