import { useMemo } from 'react';
import { Badge, Card, CardHeader, Switch } from '../../../components/ui';
import {
  convertToIDR,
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
    let idrCount = 0;
    let usd = 0;
    let usdCount = 0;

    for (const wallet of activeWallets) {
      if (wallet.currency === 'USD') {
        usd += wallet.current_balance;
        usdCount += 1;
      } else {
        idr += wallet.current_balance;
        idrCount += 1;
      }
    }

    const combinedIdr = idr + convertToIDR(usd, 'USD', usdToIdrRate);
    return { idr, idrCount, usd, usdCount, combinedIdr };
  }, [activeWallets, usdToIdrRate]);

  return (
    <Card
      variant="accent"
      padding="md"
      className="h-full flex flex-col justify-between gap-4"
    >
      <div>
        <CardHeader className="mb-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider opacity-85">
              {showCombinedBalance
                ? 'Estimasi Total Gabungan (IDR)'
                : 'Total Saldo Utama (IDR)'}
            </p>
            <p className="text-2xl sm:text-3xl font-bold font-numeric tracking-tight mt-1 truncate">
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

        <p className="text-xs font-medium opacity-80 font-numeric">
          {totals.idrCount} dompet IDR · {totals.usdCount} dompet USD aktif
        </p>
      </div>

      <div className="space-y-3 pt-3 border-t border-current/15">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium opacity-80">
              {showCombinedBalance ? 'Rincian Dompet USD' : 'Total Saldo USD'}
            </p>
            <p className="text-lg sm:text-xl font-bold font-numeric">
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

        <p className="text-[11px] font-mono opacity-80">
          Kurs acuan: {formatExchangeRate(usdToIdrRate)}
        </p>
      </div>
    </Card>
  );
}
