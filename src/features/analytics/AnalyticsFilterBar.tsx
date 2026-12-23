import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge, Button, Select } from '../../components/ui';
import { formatExchangeRate } from '../../lib/currency';
import {
  addDays,
  addMonths,
  formatMonthYear,
  formatShortDate,
  getWeekRange,
} from '../../lib/date';
import type {
  AnalyticsCurrencyFilter,
  AnalyticsFilter,
  AnalyticsPeriod,
  Wallet,
} from '../../types';

export interface AnalyticsFilterBarProps {
  filter: AnalyticsFilter;
  wallets: Wallet[];
  usdToIdrRate: number;
  onChange: (next: AnalyticsFilter) => void;
  compact?: boolean;
  showPeriodToggle?: boolean;
  showDateNavigation?: boolean;
}

const CURRENCY_OPTIONS: {
  value: AnalyticsCurrencyFilter;
  label: string;
  shortLabel: string;
}[] = [
  { value: 'IDR', label: 'IDR', shortLabel: 'IDR' },
  { value: 'USD', label: 'USD', shortLabel: 'USD' },
  { value: 'COMBINED_IDR', label: 'Gabungan', shortLabel: 'Gab.' },
];

const PERIOD_OPTIONS: { value: AnalyticsPeriod; label: string }[] = [
  { value: 'weekly', label: 'Mingguan' },
  { value: 'monthly', label: 'Bulanan' },
];

export function AnalyticsFilterBar({
  filter,
  wallets,
  usdToIdrRate,
  onChange,
  compact = false,
  showPeriodToggle = true,
  showDateNavigation = false,
}: AnalyticsFilterBarProps) {
  const compatibleWallets =
    filter.currency === 'COMBINED_IDR'
      ? wallets
      : wallets.filter((w) => w.currency === filter.currency);

  const handleCurrencyChange = (nextCurrency: AnalyticsCurrencyFilter) => {
    let nextWalletId = filter.walletId;
    if (nextCurrency !== 'COMBINED_IDR' && nextWalletId !== 'ALL') {
      const selected = wallets.find((w) => w.id === nextWalletId);
      if (!selected || selected.currency !== nextCurrency) {
        nextWalletId = 'ALL';
      }
    }
    onChange({
      ...filter,
      currency: nextCurrency,
      walletId: nextWalletId,
    });
  };

  const handlePeriodChange = (nextPeriod: AnalyticsPeriod) => {
    onChange({
      ...filter,
      period: nextPeriod,
    });
  };

  const handleNavigate = (direction: -1 | 1) => {
    const nextRef =
      filter.period === 'weekly'
        ? addDays(filter.referenceDate, direction * 7)
        : addMonths(filter.referenceDate, direction);
    onChange({
      ...filter,
      referenceDate: nextRef,
    });
  };

  const periodRangeLabel = (() => {
    if (filter.period === 'weekly') {
      const { startDate, endDate } = getWeekRange(filter.referenceDate);
      return `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`;
    }
    return formatMonthYear(filter.referenceDate);
  })();

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {/* Segmented Pill Tabs Mata Uang */}
        <div
          role="tablist"
          aria-label="Filter mata uang analitik"
          className="inline-flex items-center p-1 rounded-full bg-surface-elevated border border-border-subtle"
        >
          {CURRENCY_OPTIONS.map((opt) => {
            const active = filter.currency === opt.value;
            return (
              <button
                key={opt.value}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => handleCurrencyChange(opt.value)}
                className={[
                  compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1 text-xs',
                  'rounded-full transition-all cursor-pointer',
                  active
                    ? 'bg-surface text-primary border-[1.5px] border-border-strong shadow-[var(--shadow-neo)] font-semibold'
                    : 'text-secondary hover:text-primary font-medium border-[1.5px] border-transparent',
                ].join(' ')}
              >
                {compact ? opt.shortLabel : opt.label}
              </button>
            );
          })}
        </div>

        {/* Toggle Periode Mingguan / Bulanan */}
        {showPeriodToggle && (
          <div
            role="tablist"
            aria-label="Filter periode analitik"
            className="inline-flex items-center p-1 rounded-full bg-surface-elevated border border-border-subtle"
          >
            {PERIOD_OPTIONS.map((opt) => {
              const active = filter.period === opt.value;
              return (
                <button
                  key={opt.value}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => handlePeriodChange(opt.value)}
                  className={[
                    compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1 text-xs',
                    'rounded-full transition-all cursor-pointer',
                    active
                      ? 'bg-surface text-primary border-[1.5px] border-border-strong shadow-[var(--shadow-neo)] font-semibold'
                      : 'text-secondary hover:text-primary font-medium border-[1.5px] border-transparent',
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Dropdown Filter Dompet */}
        <div className={compact ? 'min-w-[140px] flex-1 sm:flex-none' : 'min-w-[170px]'}>
          <Select
            aria-label="Filter dompet analitik"
            selectSize="sm"
            value={filter.walletId}
            onChange={(e) =>
              onChange({ ...filter, walletId: e.target.value })
            }
          >
            <option value="ALL">Semua Dompet</option>
            {compatibleWallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.currency})
                {w.is_archived ? ' · Arsip' : ''}
              </option>
            ))}
          </Select>
        </div>

        {filter.currency === 'COMBINED_IDR' && !compact && (
          <Badge variant="transfer" mono className="ml-auto">
            {formatExchangeRate(usdToIdrRate)}
          </Badge>
        )}
      </div>

      {/* Navigasi Rentang Tanggal (opsional, dipakai di AnalyticsPage) */}
      {showDateNavigation && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="icon"
              className="h-8 w-8"
              onClick={() => handleNavigate(-1)}
              aria-label="Periode sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-bold text-primary capitalize px-2 font-numeric">
              {periodRangeLabel}
            </span>
            <Button
              variant="secondary"
              size="icon"
              className="h-8 w-8"
              onClick={() => handleNavigate(1)}
              aria-label="Periode berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
