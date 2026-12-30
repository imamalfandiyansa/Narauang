import type { ReactNode } from 'react';
import {
  Banknote,
  Briefcase,
  Coins,
  CreditCard,
  DollarSign,
  Landmark,
  PiggyBank,
  Shield,
  Smartphone,
  Sparkles,
  TrendingUp,
  Wallet as WalletIcon,
  WalletCards,
  Wifi,
  type LucideIcon,
} from 'lucide-react';
import { formatCurrency } from '../../lib/currency';
import { getReadableTextTone } from '../../lib/walletPresets';
import type { CurrencyCode, WalletType } from '../../types';

const WALLET_ICON_MAP: Record<string, LucideIcon> = {
  wallet: WalletIcon,
  banknote: Banknote,
  landmark: Landmark,
  'credit-card': CreditCard,
  'wallet-cards': WalletCards,
  'trending-up': TrendingUp,
  'piggy-bank': PiggyBank,
  coins: Coins,
  'dollar-sign': DollarSign,
  smartphone: Smartphone,
  shield: Shield,
  briefcase: Briefcase,
  sparkles: Sparkles,
};

const DEFAULT_TYPE_ICON_MAP: Record<Exclude<WalletType, 'bank'>, LucideIcon> = {
  cash: Banknote,
  ewallet: Smartphone,
  investment: TrendingUp,
  other: WalletIcon,
};

export interface WalletVisualCardData {
  name: string;
  currency: CurrencyCode;
  type: WalletType;
  icon: string;
  color: string;
  current_balance: number;
  initial_balance?: number;
  is_archived?: boolean;
}

export interface WalletVisualCardProps {
  wallet: WalletVisualCardData;
  size?: 'compact' | 'default' | 'hero';
  showInitialBalance?: boolean;
  footer?: ReactNode;
  className?: string;
}

const TYPE_UPPER_LABELS: Record<WalletType, string> = {
  cash: 'DOMPET TUNAI',
  bank: 'REKENING BANK',
  ewallet: 'E-WALLET',
  investment: 'INVESTASI',
  other: 'DOMPET LAINNYA',
};

function CardChipSvg({ stroke, fill }: { stroke: string; fill: string }) {
  return (
    <svg
      width="34"
      height="26"
      viewBox="0 0 34 26"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="32"
        height="24"
        rx="5"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.5"
      />
      <path d="M1 9H11M23 9H33M1 17H11M23 17H33" stroke={stroke} strokeWidth="1.2" />
      <rect
        x="11"
        y="6.5"
        width="12"
        height="13"
        rx="2.5"
        stroke={stroke}
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function WalletVisualCard({
  wallet,
  size = 'default',
  showInitialBalance = false,
  footer,
  className = '',
}: WalletVisualCardProps) {
  const tone = getReadableTextTone(wallet.color);
  const isLightText = tone === 'light';

  const primaryTextColor = isLightText ? '#FFFFFF' : '#0F2419';
  const secondaryTextColor = isLightText
    ? 'rgba(255, 255, 255, 0.82)'
    : 'rgba(15, 36, 25, 0.75)';
  const subtleOverlay = isLightText
    ? 'rgba(255, 255, 255, 0.14)'
    : 'rgba(15, 36, 25, 0.08)';
  const pillBorder = isLightText
    ? 'rgba(255, 255, 255, 0.34)'
    : 'rgba(15, 36, 25, 0.26)';
  const chipFill = isLightText
    ? 'rgba(255, 255, 255, 0.18)'
    : 'rgba(15, 36, 25, 0.10)';

  const paddingClass =
    size === 'compact'
      ? 'p-4'
      : size === 'hero'
        ? 'p-5 sm:p-6 min-h-[176px] sm:min-h-[192px]'
        : 'p-4 sm:p-5 min-h-[164px]';

  const balanceTextClass =
    size === 'compact'
      ? 'text-xl sm:text-2xl'
      : size === 'hero'
        ? 'text-2xl sm:text-3xl'
        : 'text-xl sm:text-2xl';

  const isBank = wallet.type === 'bank';
  const isDigital = wallet.type === 'ewallet' || wallet.type === 'investment';
  const isCashStyle = wallet.type === 'cash' || wallet.type === 'other';

  const normalizedIconKey = wallet.icon?.trim().toLowerCase() ?? '';
  const SelectedIcon = normalizedIconKey
    ? WALLET_ICON_MAP[normalizedIconKey]
    : undefined;
  const FallbackIcon =
    wallet.type === 'bank' ? undefined : DEFAULT_TYPE_ICON_MAP[wallet.type];
  const BadgeIcon = SelectedIcon ?? FallbackIcon;

  return (
    <div
      className={[
        'rounded-2xl border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-card)] overflow-hidden flex flex-col',
        wallet.is_archived ? 'opacity-85' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* Badan Kartu Penuh Warna */}
      <div
        className={['relative overflow-hidden flex flex-col justify-between flex-1', paddingClass].join(' ')}
        style={{
          backgroundColor: wallet.color,
          color: primaryTextColor,
        }}
      >
        {/* Pola Geometris Halus Berdasarkan Tipe Dompet */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {isBank && (
            <>
              <div
                className="absolute -right-10 -top-10 w-40 h-40 rounded-full"
                style={{ backgroundColor: subtleOverlay }}
              />
              <div
                className="absolute right-8 -bottom-16 w-44 h-44 rounded-full border-2"
                style={{ borderColor: subtleOverlay }}
              />
            </>
          )}

          {isDigital && (
            <>
              <div
                className="absolute -right-8 top-4 w-36 h-36 rounded-3xl rotate-12"
                style={{ backgroundColor: subtleOverlay }}
              />
              <div
                className="absolute right-14 -bottom-10 w-28 h-28 rounded-2xl -rotate-12 border-2"
                style={{ borderColor: subtleOverlay }}
              />
            </>
          )}

          {isCashStyle && (
            <div
              className="absolute inset-2.5 rounded-xl border border-dashed"
              style={{ borderColor: pillBorder }}
            />
          )}
        </div>

        {/* Baris Atas: Ikon Dompet (atau Chip Fallback) + Badge Mata Uang */}
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {BadgeIcon ? (
              <span
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
                style={{
                  backgroundColor: subtleOverlay,
                  borderColor: pillBorder,
                }}
              >
                <BadgeIcon className="h-4 w-4" aria-hidden="true" />
              </span>
            ) : (
              <div className="flex items-center gap-2">
                <CardChipSvg stroke={pillBorder} fill={chipFill} />
                <Wifi
                  className="h-4 w-4 rotate-90 opacity-75 shrink-0"
                  aria-hidden="true"
                />
              </div>
            )}

            <div className="min-w-0">
              <span
                className="block text-[10px] font-bold uppercase tracking-widest leading-tight truncate"
                style={{ color: secondaryTextColor }}
              >
                {TYPE_UPPER_LABELS[wallet.type]}
              </span>
              <p className="text-sm sm:text-base font-extrabold tracking-tight leading-snug truncate mt-0.5">
                {wallet.name.trim() || 'Nama Dompet'}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            <div className="flex items-center gap-1.5">
              {isBank && BadgeIcon && (
                <Wifi
                  className="h-3.5 w-3.5 rotate-90 opacity-75 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span
                className="font-mono text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border"
                style={{
                  backgroundColor: subtleOverlay,
                  borderColor: pillBorder,
                }}
              >
                {wallet.currency}
              </span>
            </div>
            {wallet.is_archived && (
              <span
                className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border"
                style={{
                  backgroundColor: subtleOverlay,
                  borderColor: pillBorder,
                }}
              >
                Arsip
              </span>
            )}
          </div>
        </div>

        {/* Baris Bawah: Saldo Utama */}
        <div className="relative z-10 mt-5 pt-2">
          <p
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: secondaryTextColor }}
          >
            {wallet.is_archived ? 'Saldo Terakhir' : 'Saldo Tersedia'}
          </p>
          <p
            className={[
              'font-extrabold font-numeric tracking-tight leading-tight mt-0.5 truncate',
              balanceTextClass,
            ].join(' ')}
          >
            {formatCurrency(wallet.current_balance, wallet.currency)}
          </p>

          {showInitialBalance && wallet.initial_balance !== undefined && (
            <p
              className="text-[11px] font-medium font-numeric mt-1"
              style={{ color: secondaryTextColor }}
            >
              Saldo awal:{' '}
              {formatCurrency(wallet.initial_balance, wallet.currency)}
            </p>
          )}
        </div>
      </div>

      {/* Footer Aksi (opsional, tampil di halaman Dompet di atas latar surface semantik) */}
      {footer && (
        <div className="bg-surface text-primary border-t-[1.5px] border-border-strong px-3.5 py-2.5">
          {footer}
        </div>
      )}
    </div>
  );
}
