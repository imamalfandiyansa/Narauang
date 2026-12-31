import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Repeat, ShieldCheck } from 'lucide-react';
import { Button, Card } from '../../components/ui';
import {
  formatMonthYear,
  formatShortDate,
  getCalendarMonthGrid,
  getTodayDateString,
  getWeekRange,
  parseLocalDate,
  WEEKDAY_LABELS_ID,
} from '../../lib/date';
import type {
  CalendarDaySummary,
  CalendarDebtEvent,
  CurrencyCode,
  Subscription,
} from '../../types';

export interface CashflowCalendarProps {
  mode: 'week' | 'month';
  referenceDate: string; // 'YYYY-MM-DD'
  selectedDate: string; // 'YYYY-MM-DD'
  daySummaries: Map<string, CalendarDaySummary>;
  debtEventsByDate?: Map<string, CalendarDebtEvent[]>;
  subscriptionsByDate?: Map<string, Subscription[]>;
  currencyDisplay: CurrencyCode;
  onSelectDate: (date: string) => void;
  onNavigatePrev: () => void;
  onNavigateNext: () => void;
  onGoToday?: () => void;
  headerExtra?: ReactNode;
  className?: string;
}

function formatCompactCellNumber(
  amount: number,
  currency: CurrencyCode,
): string {
  const abs = Math.abs(amount);

  if (currency === 'USD') {
    if (abs >= 1_000_000) {
      return `$${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
    }
    if (abs >= 1_000) {
      return `$${(abs / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
    }
    return `$${abs.toFixed(abs % 1 === 0 ? 0 : 1)}`;
  }

  if (abs >= 1_000_000_000) {
    return `${(abs / 1_000_000_000).toFixed(1).replace('.', ',').replace(/,0$/, '')}M`;
  }
  if (abs >= 1_000_000) {
    return `${(abs / 1_000_000).toFixed(1).replace('.', ',').replace(/,0$/, '')}jt`;
  }
  if (abs >= 1_000) {
    return `${Math.round(abs / 1_000)}k`;
  }
  return String(Math.round(abs));
}

export function CashflowCalendar({
  mode,
  referenceDate,
  selectedDate,
  daySummaries,
  debtEventsByDate,
  subscriptionsByDate,
  currencyDisplay,
  onSelectDate,
  onNavigatePrev,
  onNavigateNext,
  onGoToday,
  headerExtra,
  className = '',
}: CashflowCalendarProps) {
  const today = getTodayDateString();

  const weekRange = mode === 'week' ? getWeekRange(referenceDate) : null;
  const monthGrid = mode === 'month' ? getCalendarMonthGrid(referenceDate) : [];

  const periodTitle =
    mode === 'week' && weekRange
      ? `${formatShortDate(weekRange.startDate)} – ${formatShortDate(weekRange.endDate)}`
      : formatMonthYear(referenceDate);

  return (
    <Card
      variant="default"
      padding="none"
      className={['overflow-hidden', className].filter(Boolean).join(' ')}
    >
      {/* Strip Header Bulan Bernuansa Emerald-Mist */}
      <div className="bg-calendar-header border-b border-border-subtle px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Button
            variant="secondary"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={onNavigatePrev}
            aria-label={
              mode === 'week' ? 'Minggu sebelumnya' : 'Bulan sebelumnya'
            }
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <h2 className="text-sm sm:text-base font-bold text-primary capitalize px-1.5 truncate font-numeric">
            {periodTitle}
          </h2>

          <Button
            variant="secondary"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={onNavigateNext}
            aria-label={
              mode === 'week' ? 'Minggu berikutnya' : 'Bulan berikutnya'
            }
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onGoToday && (
            <Button variant="ghost" size="sm" onClick={onGoToday}>
              Hari Ini
            </Button>
          )}
          {headerExtra}
        </div>
      </div>

      {/* Konten Grid Kalender */}
      <div className="p-4 sm:p-5">

      {/* Label Hari (Sen - Min) */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 mb-1.5">
        {WEEKDAY_LABELS_ID.map((dayLabel) => (
          <div
            key={dayLabel}
            className="text-center text-[11px] font-semibold uppercase tracking-wider text-muted py-1"
          >
            {dayLabel}
          </div>
        ))}
      </div>

      {/* Isi Grid: Mode 1 Minggu vs Mode 1 Bulan */}
      {mode === 'week' && weekRange ? (
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {weekRange.days.map((dateStr) => {
            const summary = daySummaries.get(dateStr);
            const isToday = dateStr === today;
            const isSelected = dateStr === selectedDate;
            const dayNum = parseLocalDate(dateStr).getDate();

            const hasIncome = Boolean(summary && summary.income > 0);
            const hasExpense = Boolean(summary && summary.expense > 0);
            const isNoSpend = Boolean(summary?.isNoSpendDay);
            const dayDebtEvents = debtEventsByDate?.get(dateStr) ?? [];
            const hasDebtEvent = dayDebtEvents.length > 0;
            const daySubs = subscriptionsByDate?.get(dateStr) ?? [];
            const hasSubscription = daySubs.length > 0;

            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => onSelectDate(dateStr)}
                aria-pressed={isSelected}
                aria-label={`Tanggal ${dateStr}`}
                className={[
                  'min-w-0 flex flex-col items-center justify-between py-2 px-1 rounded-xl transition-all cursor-pointer min-h-[64px] sm:min-h-[76px]',
                  isSelected
                    ? 'bg-accent-soft text-primary border-[1.5px] border-border-strong shadow-[var(--shadow-neo)]'
                    : isToday
                      ? 'bg-surface-elevated text-primary border-[1.5px] border-accent'
                      : 'bg-surface-elevated/50 hover:bg-surface-elevated text-primary border border-border-subtle',
                ].join(' ')}
              >
                <div className="flex items-center justify-center gap-0.5 w-full">
                  <span
                    className={[
                      'text-xs sm:text-sm font-numeric',
                      isSelected || isToday
                        ? 'font-bold text-accent'
                        : 'font-semibold text-primary',
                    ].join(' ')}
                  >
                    {dayNum}
                  </span>
                  {isNoSpend && (
                    <ShieldCheck
                      className="h-3 w-3 text-streak shrink-0 hidden sm:inline"
                      aria-hidden="true"
                    />
                  )}
                </div>

                {/* Indikator titik (selalu tampil rapi di mobile) */}
                <div className="flex items-center justify-center gap-1 mt-1.5">
                  {hasIncome && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-income"
                      aria-hidden="true"
                    />
                  )}
                  {hasExpense && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-expense"
                      aria-hidden="true"
                    />
                  )}
                  {isNoSpend && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-streak"
                      aria-hidden="true"
                    />
                  )}
                  {hasDebtEvent && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-debt"
                      aria-hidden="true"
                    />
                  )}
                  {hasSubscription && (
                    <Repeat
                      className="h-2.5 w-2.5 text-subscription shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </div>

                {/* Nominal ringkas pada layar sm ke atas */}
                <div className="hidden sm:flex flex-col items-center w-full mt-1 leading-tight">
                  {hasIncome && summary && (
                    <span className="text-[10px] font-semibold font-numeric text-income truncate max-w-full">
                      +{formatCompactCellNumber(summary.income, currencyDisplay)}
                    </span>
                  )}
                  {hasExpense && summary && (
                    <span className="text-[10px] font-semibold font-numeric text-expense truncate max-w-full">
                      -{formatCompactCellNumber(summary.expense, currencyDisplay)}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {monthGrid.map((cell) => {
            const summary = daySummaries.get(cell.date);
            const isToday = cell.date === today;
            const isSelected = cell.date === selectedDate;

            const hasIncome = Boolean(summary && summary.income > 0);
            const hasExpense = Boolean(summary && summary.expense > 0);
            const isNoSpend = Boolean(summary?.isNoSpendDay);
            const hasActivity = Boolean(
              summary && (summary.transactionCount > 0 || isNoSpend),
            );
            const dayDebtEvents = debtEventsByDate?.get(cell.date) ?? [];
            const hasDebtEvent = dayDebtEvents.length > 0;
            const hasDueDate = dayDebtEvents.some((ev) => ev.isDueDate);
            const daySubs = subscriptionsByDate?.get(cell.date) ?? [];
            const hasSubscription = daySubs.length > 0;

            return (
              <button
                key={cell.date}
                type="button"
                onClick={() => onSelectDate(cell.date)}
                aria-pressed={isSelected}
                aria-label={`Tanggal ${cell.date}`}
                className={[
                  'min-w-0 flex flex-col justify-between p-1.5 sm:p-2 rounded-xl transition-all text-left cursor-pointer',
                  'min-h-[48px] sm:min-h-[68px] md:min-h-[78px]',
                  !cell.isCurrentMonth ? 'opacity-40' : '',
                  isSelected
                    ? 'bg-accent-soft text-primary border-[1.5px] border-border-strong shadow-[var(--shadow-neo)]'
                    : isToday
                      ? 'bg-surface-elevated text-primary border-[1.5px] border-accent'
                      : 'bg-surface hover:bg-surface-elevated/80 text-primary border border-border-subtle',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {/* Baris atas: angka tanggal + penanda No-Spend & Hutang/Jatuh Tempo */}
                <div className="flex items-center justify-between gap-0.5 w-full">
                  <span
                    className={[
                      'text-xs sm:text-sm font-numeric leading-none',
                      isSelected || isToday
                        ? 'font-bold text-accent'
                        : 'font-semibold text-primary',
                    ].join(' ')}
                  >
                    {cell.dayNumber}
                  </span>

                  <div className="inline-flex items-center gap-1 shrink-0">
                    {hasSubscription && (
                      <span
                        title={`Jadwal langganan: ${daySubs.map((s) => s.name).join(', ')}`}
                        className="hidden md:inline-flex items-center text-subscription"
                      >
                        <Repeat className="h-3 w-3" aria-hidden="true" />
                      </span>
                    )}
                    {hasDebtEvent && (
                      <span
                        title={
                          hasDueDate
                            ? 'Ada jatuh tempo Hutang / Piutang'
                            : 'Ada catatan Hutang / Piutang'
                        }
                        className="hidden md:inline-block w-2 h-2 rounded-full bg-debt"
                        aria-hidden="true"
                      />
                    )}
                    {isNoSpend && (
                      <span
                        title="No-Spend Day"
                        className="hidden sm:inline-flex items-center text-streak"
                      >
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                </div>

                {/* Indikator titik untuk mobile (< md) */}
                <div className="flex md:hidden items-center justify-center gap-1 mt-1.5 min-h-[6px]">
                  {hasIncome && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-income"
                      aria-hidden="true"
                    />
                  )}
                  {hasExpense && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-expense"
                      aria-hidden="true"
                    />
                  )}
                  {isNoSpend && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-streak"
                      aria-hidden="true"
                    />
                  )}
                  {hasDebtEvent && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-debt"
                      aria-hidden="true"
                    />
                  )}
                  {hasSubscription && (
                    <Repeat
                      className="h-2.5 w-2.5 text-subscription shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  {!hasIncome &&
                    !hasExpense &&
                    !isNoSpend &&
                    !hasDebtEvent &&
                    !hasSubscription &&
                    hasActivity && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-transfer"
                        aria-hidden="true"
                      />
                    )}
                </div>

                {/* Nominal ringkas + dot untuk Desktop (>= md) */}
                <div className="hidden md:flex flex-col gap-0.5 w-full mt-1.5 min-w-0">
                  {hasIncome && summary && (
                    <span className="text-[10px] font-bold font-numeric text-income leading-tight truncate">
                      +{formatCompactCellNumber(summary.income, currencyDisplay)}
                    </span>
                  )}
                  {hasExpense && summary && (
                    <span className="text-[10px] font-bold font-numeric text-expense leading-tight truncate">
                      -{formatCompactCellNumber(summary.expense, currencyDisplay)}
                    </span>
                  )}
                  {!hasIncome && !hasExpense && isNoSpend && (
                    <span className="text-[10px] font-semibold text-streak leading-tight truncate">
                      No-Spend
                    </span>
                  )}
                  {!hasIncome && !hasExpense && !isNoSpend && hasActivity && (
                    <span className="text-[10px] font-semibold text-transfer leading-tight truncate">
                      Transfer
                    </span>
                  )}
                  {!hasIncome &&
                    !hasExpense &&
                    !isNoSpend &&
                    !hasActivity &&
                    hasDebtEvent && (
                      <span className="text-[10px] font-semibold text-debt leading-tight truncate">
                        {hasDueDate ? 'Jatuh Tempo' : 'Hutang/Piutang'}
                      </span>
                    )}
                  {!hasIncome &&
                    !hasExpense &&
                    !isNoSpend &&
                    !hasActivity &&
                    !hasDebtEvent &&
                    hasSubscription && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-subscription leading-tight truncate">
                        <Repeat className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {daySubs.length === 1
                            ? daySubs[0].name
                            : `${daySubs.length} Langganan`}
                        </span>
                      </span>
                    )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Legenda Ringkas */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-4 pt-3 border-t border-border-subtle text-[11px] font-medium text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-income" aria-hidden="true" />
          Pemasukan
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-expense" aria-hidden="true" />
          Pengeluaran
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-streak" aria-hidden="true" />
          No-Spend Day
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-transfer" aria-hidden="true" />
          Transfer
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-debt" aria-hidden="true" />
          Hutang / Jatuh Tempo
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Repeat className="h-3 w-3 text-subscription" aria-hidden="true" />
          Tagihan Langganan
        </span>
      </div>
      </div>
    </Card>
  );
}
