import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  HandCoins,
  Maximize2,
  Minimize2,
  Repeat,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button } from '../../../components/ui';
import { formatCurrency } from '../../../lib/currency';
import {
  addDays,
  addMonths,
  formatDisplayDate,
  getTodayDateString,
} from '../../../lib/date';
import { buildCalendarDebtEventsMap } from '../../../services/debtService';
import { buildCalendarSubscriptionsMap } from '../../../services/subscriptionService';
import { buildCalendarDaySummaries } from '../../../services/transactionService';
import type {
  AnalyticsCurrencyFilter,
  DailyCheckin,
  Debt,
  Subscription,
  TransactionWithRelations,
} from '../../../types';
import { CashflowCalendar } from '../../calendar/CashflowCalendar';

export interface CashflowCalendarWidgetProps {
  transactions: TransactionWithRelations[];
  checkins: DailyCheckin[];
  debts?: Debt[];
  subscriptions?: Subscription[];
  usdToIdrRate: number;
}

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(min-width: 768px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const handler = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return isDesktop;
}

const CURRENCY_PILLS: { value: AnalyticsCurrencyFilter; label: string }[] = [
  { value: 'IDR', label: 'IDR' },
  { value: 'USD', label: 'USD' },
  { value: 'COMBINED_IDR', label: 'Gab.' },
];

export function CashflowCalendarWidget({
  transactions,
  checkins,
  debts = [],
  subscriptions = [],
  usdToIdrRate,
}: CashflowCalendarWidgetProps) {
  const isDesktop = useIsDesktop();
  const today = getTodayDateString();

  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [referenceDate, setReferenceDate] = useState(today);
  const [selectedDate, setSelectedDate] = useState(today);
  const [currencyFilter, setCurrencyFilter] =
    useState<AnalyticsCurrencyFilter>('IDR');

  const calendarMode: 'week' | 'month' =
    isDesktop || mobileExpanded ? 'month' : 'week';

  const daySummaries = useMemo(
    () =>
      buildCalendarDaySummaries({
        transactions,
        checkins,
        currencyFilter,
        usdToIdrRate,
      }),
    [transactions, checkins, currencyFilter, usdToIdrRate],
  );

  const debtEventsByDate = useMemo(
    () => buildCalendarDebtEventsMap(debts),
    [debts],
  );

  const subscriptionsByDate = useMemo(
    () => buildCalendarSubscriptionsMap(subscriptions),
    [subscriptions],
  );

  const displayCurrency = currencyFilter === 'USD' ? 'USD' : 'IDR';
  const selectedSummary = daySummaries.get(selectedDate);
  const selectedDebtEvents = debtEventsByDate.get(selectedDate) ?? [];
  const selectedSubscriptions = subscriptionsByDate.get(selectedDate) ?? [];

  const handlePrev = () => {
    setReferenceDate((prev) =>
      calendarMode === 'week' ? addDays(prev, -7) : addMonths(prev, -1),
    );
  };

  const handleNext = () => {
    setReferenceDate((prev) =>
      calendarMode === 'week' ? addDays(prev, 7) : addMonths(prev, 1),
    );
  };

  const handleGoToday = () => {
    const current = getTodayDateString();
    setReferenceDate(current);
    setSelectedDate(current);
  };

  return (
    <div className="space-y-2.5">
      {/* Bar mini header khusus widget */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2">
          <h2 className="text-sm sm:text-base font-bold text-primary">
            Kalender Arus Kas
          </h2>
          <div
            role="tablist"
            aria-label="Mata uang kalender home"
            className="inline-flex items-center p-0.5 rounded-full bg-surface-elevated border border-border-subtle"
          >
            {CURRENCY_PILLS.map((pill) => {
              const active = currencyFilter === pill.value;
              return (
                <button
                  key={pill.value}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setCurrencyFilter(pill.value)}
                  className={[
                    'px-2 py-0.5 rounded-full text-[11px] transition-all cursor-pointer',
                    active
                      ? 'bg-surface text-primary border border-border-strong font-semibold'
                      : 'text-muted hover:text-primary font-medium',
                  ].join(' ')}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        <Link
          to="/calendar"
          className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
        >
          <span>Buka Kalender</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <CashflowCalendar
        mode={calendarMode}
        referenceDate={referenceDate}
        selectedDate={selectedDate}
        daySummaries={daySummaries}
        debtEventsByDate={debtEventsByDate}
        subscriptionsByDate={subscriptionsByDate}
        currencyDisplay={displayCurrency}
        onSelectDate={setSelectedDate}
        onNavigatePrev={handlePrev}
        onNavigateNext={handleNext}
        onGoToday={handleGoToday}
        headerExtra={
          !isDesktop ? (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={
                mobileExpanded ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )
              }
              onClick={() => setMobileExpanded((prev) => !prev)}
            >
              {mobileExpanded ? '1 Minggu' : 'Lihat Sebulan'}
            </Button>
          ) : undefined
        }
      />

      {/* Ringkasan 1 baris tanggal yang diklik */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-surface border border-border-subtle text-xs">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <span className="font-bold font-numeric text-primary">
            {formatDisplayDate(selectedDate)}
          </span>
          {selectedSummary?.isNoSpendDay && (
            <Badge variant="streak" className="text-[10px] px-2 py-0">
              <ShieldCheck className="h-3 w-3" />
              No-Spend
            </Badge>
          )}
          {selectedDebtEvents.length > 0 && (
            <Link to="/wallets?tab=debts" className="inline-flex">
              <Badge
                variant="debt"
                className="text-[10px] px-2 py-0 hover:opacity-90 transition-opacity"
              >
                <HandCoins className="h-3 w-3" />
                {selectedDebtEvents.length} Hutang/Jatuh Tempo
              </Badge>
            </Link>
          )}
          {selectedSubscriptions.length > 0 && (
            <Link
              to="/transactions?tab=subscriptions"
              className="inline-flex"
            >
              <Badge
                variant="subscription"
                className="text-[10px] px-2 py-0 hover:opacity-90 transition-opacity"
              >
                <Repeat className="h-3 w-3" />
                {selectedSubscriptions.length} Langganan
              </Badge>
            </Link>
          )}
        </div>

        <div className="flex items-center gap-3 font-numeric">
          <span className="font-semibold text-income">
            +
            {formatCurrency(selectedSummary?.income ?? 0, displayCurrency, {
              compact: true,
            })}
          </span>
          <span className="font-semibold text-expense">
            -
            {formatCurrency(selectedSummary?.expense ?? 0, displayCurrency, {
              compact: true,
            })}
          </span>
        </div>
      </div>
    </div>
  );
}
