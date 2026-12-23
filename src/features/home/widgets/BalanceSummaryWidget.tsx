import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Card,
  CardHeader,
  CategoryIcon,
  Switch,
} from '../../../components/ui';
import {
  convertToIDR,
  formatCurrency,
  formatExchangeRate,
  formatIDR,
  formatUSD,
} from '../../../lib/currency';
import type { Wallet } from '../../../types';

export interface BalanceSummaryWidgetProps {
  wallets: Wallet[];
  usdToIdrRate: number;
  showCombinedBalance: boolean;
  onToggleCombinedBalance: (nextValue: boolean) => void | Promise<void>;
}

export function BalanceSummaryWidget({
  wallets,
  usdToIdrRate,
  showCombinedBalance,
  onToggleCombinedBalance,
}: BalanceSummaryWidgetProps) {
  const activeWallets = useMemo(
    () => wallets.filter((w) => !w.is_archived),
    [wallets],
  );

  const totals = useMemo(() => {
    let idr = 0;
    let usd = 0;
    for (const wallet of activeWallets) {
      if (wallet.currency === 'USD') {
        usd += wallet.current_balance;
      } else {
        idr += wallet.current_balance;
      }
    }
    const combinedIdr = idr + convertToIDR(usd, 'USD', usdToIdrRate);
    return { idr, usd, combinedIdr };
  }, [activeWallets, usdToIdrRate]);

  return (
    <Card variant="default" padding="none" className="overflow-hidden flex flex-col">
      {/* Hero Balance Accent Block */}
      <div className="bg-accent text-on-accent p-4 sm:p-5 border-b-[1.5px] border-border-strong">
        <CardHeader className="mb-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider opacity-85">
              {showCombinedBalance
                ? 'Estimasi Total Gabungan (IDR)'
                : 'Total Saldo Utama (IDR)'}
            </p>
            <p className="text-2xl sm:text-3xl font-bold font-numeric tracking-tight mt-1">
              {showCombinedBalance
                ? formatIDR(totals.combinedIdr)
                : formatIDR(totals.idr)}
            </p>
          </div>

          <Badge
            variant="neutral"
            mono
            className="bg-surface/95 text-primary border-border-strong shrink-0"
          >
            {showCombinedBalance ? 'GABUNGAN' : 'IDR + USD'}
          </Badge>
        </CardHeader>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-current/15">
          <div>
            <p className="text-[11px] font-medium opacity-80">
              {showCombinedBalance ? 'Rincian Dompet USD' : 'Total Saldo USD'}
            </p>
            <p className="text-base sm:text-lg font-bold font-numeric">
              {formatUSD(totals.usd)}
            </p>
          </div>

          <div className="flex items-center gap-2 bg-surface/95 text-primary px-3 py-1.5 rounded-xl border-[1.5px] border-border-strong">
            <span className="text-xs font-semibold">Estimasi Gabungan</span>
            <Switch
              checked={showCombinedBalance}
              onCheckedChange={(checked) => void onToggleCombinedBalance(checked)}
            />
          </div>
        </div>

        <p className="text-[11px] font-mono opacity-80 mt-2.5">
          Kurs manual: {formatExchangeRate(usdToIdrRate)}
        </p>
      </div>

      {/* Mini Wallet Cards Horizontal Scrollable Strip */}
      <div className="p-4 sm:p-5 bg-surface space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-muted">
            Dompet Aktif ({activeWallets.length})
          </span>
          <Link
            to="/wallets"
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
          >
            <span>Kelola</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {activeWallets.length === 0 ? (
          <p className="text-xs text-muted py-2">
            Belum ada dompet aktif. Tambahkan dompet pertamamu di halaman Dompet.
          </p>
        ) : (
          <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1">
            {activeWallets.map((wallet) => (
              <Link
                key={wallet.id}
                to="/wallets"
                className="min-w-[152px] max-w-[190px] shrink-0 p-3 rounded-xl bg-surface-elevated border border-border-subtle hover:border-border-strong transition-colors flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <CategoryIcon
                    iconName={wallet.icon}
                    color={wallet.color}
                    size="sm"
                  />
                  <Badge
                    variant={wallet.currency === 'USD' ? 'transfer' : 'neutral'}
                    mono
                    className="px-1.5 py-0 text-[10px]"
                  >
                    {wallet.currency}
                  </Badge>
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-secondary truncate">
                    {wallet.name}
                  </p>
                  <p className="text-sm font-bold font-numeric text-primary truncate mt-0.5">
                    {formatCurrency(wallet.current_balance, wallet.currency)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
