import type { CurrencyCode } from '../types';

export const DEFAULT_USD_TO_IDR_RATE = 16000;

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export interface FormatCurrencyOptions {
  compact?: boolean;
  showSign?: boolean;
  maximumFractionDigits?: number;
}

export function getCurrencyPrefix(currency: CurrencyCode): string {
  return currency === 'USD' ? '$' : 'Rp';
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode,
  options: FormatCurrencyOptions = {},
): string {
  const { compact = false, showSign = false, maximumFractionDigits } = options;
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const absAmount = Math.abs(safeAmount);

  const sign =
    safeAmount < 0 ? '-' : showSign && safeAmount > 0 ? '+' : '';

  if (currency === 'USD') {
    const formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      notation: compact ? 'compact' : 'standard',
      minimumFractionDigits: compact ? 0 : 2,
      maximumFractionDigits: maximumFractionDigits ?? (compact ? 1 : 2),
    });

    return `${sign}${formatter.format(absAmount)}`;
  }

  if (compact) {
    if (absAmount >= 1_000_000_000) {
      const value = new Intl.NumberFormat('id-ID', {
        maximumFractionDigits: maximumFractionDigits ?? 1,
      }).format(absAmount / 1_000_000_000);
      return `${sign}Rp ${value} M`;
    }
    if (absAmount >= 1_000_000) {
      const value = new Intl.NumberFormat('id-ID', {
        maximumFractionDigits: maximumFractionDigits ?? 1,
      }).format(absAmount / 1_000_000);
      return `${sign}Rp ${value} jt`;
    }
    if (absAmount >= 1_000) {
      const value = new Intl.NumberFormat('id-ID', {
        maximumFractionDigits: maximumFractionDigits ?? 1,
      }).format(absAmount / 1_000);
      return `${sign}Rp ${value} rb`;
    }
  }

  const formattedNumber = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maximumFractionDigits ?? 0,
  }).format(absAmount);

  return `${sign}Rp ${formattedNumber}`;
}

export function formatIDR(
  amount: number,
  options?: FormatCurrencyOptions,
): string {
  return formatCurrency(amount, 'IDR', options);
}

export function formatUSD(
  amount: number,
  options?: FormatCurrencyOptions,
): string {
  return formatCurrency(amount, 'USD', options);
}

export function convertToIDR(
  amount: number,
  currency: CurrencyCode,
  usdToIdrRate: number = DEFAULT_USD_TO_IDR_RATE,
): number {
  const safeRate = usdToIdrRate > 0 ? usdToIdrRate : DEFAULT_USD_TO_IDR_RATE;
  if (currency === 'USD') {
    return amount * safeRate;
  }
  return amount;
}

export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  usdToIdrRate: number = DEFAULT_USD_TO_IDR_RATE,
): number {
  if (from === to) return amount;
  const safeRate = usdToIdrRate > 0 ? usdToIdrRate : DEFAULT_USD_TO_IDR_RATE;
  if (from === 'USD' && to === 'IDR') {
    return amount * safeRate;
  }
  return amount / safeRate;
}

export function formatExchangeRate(
  usdToIdrRate: number = DEFAULT_USD_TO_IDR_RATE,
): string {
  return `1 USD = ${formatIDR(usdToIdrRate)}`;
}
