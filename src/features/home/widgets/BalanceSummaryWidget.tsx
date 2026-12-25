import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Switch,
} from '../../../components/ui';
import {
  convertToIDR,
  formatExchangeRate,
  formatIDR,
  formatUSD,
} from '../../../lib/currency';
import type { Wallet } from '../../../types';
import { WalletVisualCard } from '../../wallets/WalletVisualCard';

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
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const activeWallets = useMemo(
    () => wallets.filter((w) => !w.is_archived),
    [wallets],
  );

  useEffect(() => {
    if (activeIndex >= activeWallets.length && activeWallets.length > 0) {
      setActiveIndex(activeWallets.length - 1);
    }
  }, [activeIndex, activeWallets.length]);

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

  const scrollToSlide = (targetIndex: number) => {
    const container = carouselRef.current;
    if (!container || activeWallets.length === 0) return;

    const clamped = Math.max(0, Math.min(activeWallets.length - 1, targetIndex));
    const slideElement = container.children[clamped] as HTMLElement | undefined;
    if (slideElement) {
      container.scrollTo({
        left: slideElement.offsetLeft,
        behavior: 'smooth',
      });
    }
    setActiveIndex(clamped);
  };

  const handleCarouselScroll = () => {
    const container = carouselRef.current;
    if (!container || activeWallets.length <= 1) return;

    const slideWidth = container.clientWidth;
    if (slideWidth <= 0) return;
    const nextIndex = Math.round(container.scrollLeft / slideWidth);
    const clamped = Math.max(0, Math.min(activeWallets.length - 1, nextIndex));
    if (clamped !== activeIndex) {
      setActiveIndex(clamped);
    }
  };

  return (
    <Card
      variant="default"
      padding="none"
      className="overflow-hidden flex flex-col"
    >
      {/* Hero Balance Accent Block */}
      <div className="bg-accent text-on-accent p-4 sm:p-5 border-b-[1.5px] border-border-strong">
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
          Kurs acuan: {formatExchangeRate(usdToIdrRate)}
        </p>
      </div>

      {/* Carousel Kartu Dompet Besar */}
      <div className="p-4 sm:p-5 bg-surface space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-bold uppercase tracking-wider text-muted truncate">
              Kartu Dompet ({activeWallets.length})
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {activeWallets.length > 1 && (
              <div className="hidden sm:flex items-center gap-1 mr-1">
                <Button
                  variant="secondary"
                  size="icon"
                  className="h-7 w-7"
                  disabled={activeIndex <= 0}
                  onClick={() => scrollToSlide(activeIndex - 1)}
                  aria-label="Kartu dompet sebelumnya"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  className="h-7 w-7"
                  disabled={activeIndex >= activeWallets.length - 1}
                  onClick={() => scrollToSlide(activeIndex + 1)}
                  aria-label="Kartu dompet berikutnya"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}

            <Link
              to="/wallets"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
            >
              <span>Kelola Dompet</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {activeWallets.length === 0 ? (
          <p className="text-xs text-muted py-3">
            Belum ada dompet aktif. Tambahkan dompet pertamamu di halaman Dompet.
          </p>
        ) : (
          <div className="space-y-3">
            {/* Viewport Scroll-Snap Horizontal */}
            <div
              ref={carouselRef}
              onScroll={handleCarouselScroll}
              className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-1"
            >
              {activeWallets.map((wallet) => (
                <div
                  key={wallet.id}
                  className="w-full shrink-0 snap-center px-0.5"
                >
                  <Link
                    to="/wallets"
                    className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-2xl"
                  >
                    <WalletVisualCard wallet={wallet} size="hero" />
                  </Link>
                </div>
              ))}
            </div>

            {/* Indikator Titik (Dots) + Counter */}
            {activeWallets.length > 1 && (
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div
                  className="flex items-center gap-1.5"
                  role="tablist"
                  aria-label="Pilih kartu dompet"
                >
                  {activeWallets.map((wallet, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={wallet.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Tampilkan kartu ${wallet.name}`}
                        onClick={() => scrollToSlide(idx)}
                        className={[
                          'h-2 rounded-full transition-all cursor-pointer',
                          isActive
                            ? 'w-6 bg-accent border border-border-strong'
                            : 'w-2 bg-border-subtle hover:bg-muted',
                        ].join(' ')}
                      />
                    );
                  })}
                </div>

                <span className="text-[11px] font-medium font-numeric text-muted">
                  {activeIndex + 1} / {activeWallets.length} · Geser kartu
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
