import { useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Wallet as WalletIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardTitle,
  SPRING_CAROUSEL,
} from '../../../components/ui';
import type { Wallet } from '../../../types';
import { WalletVisualCard } from '../../wallets/WalletVisualCard';

export interface WalletCardsWidgetProps {
  wallets: Wallet[];
  isFullWidth?: boolean;
}

const SWIPE_THRESHOLD_PX = 40;

export function WalletCardsWidget({
  wallets,
  isFullWidth = false,
}: WalletCardsWidgetProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const activeWallets = useMemo(
    () => wallets.filter((w) => !w.is_archived),
    [wallets],
  );

  // Clamp otomatis apabila jumlah dompet berkurang (mis. setelah arsip/hapus)
  const maxIndex = Math.max(0, activeWallets.length - 1);
  const safeIndex = Math.min(activeIndex, maxIndex);

  useEffect(() => {
    if (safeIndex !== activeIndex) {
      setActiveIndex(safeIndex);
    }
  }, [safeIndex, activeIndex]);

  const handlePrev = () => {
    setActiveIndex((prev) => Math.max(0, Math.min(prev, maxIndex) - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => Math.min(maxIndex, prev + 1));
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || activeWallets.length <= 1) return;
    const touch = event.changedTouches[0];
    if (!touch) return;

    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    // Hanya geser jika gerakan dominan horizontal dan melewati ambang 40px
    if (
      Math.abs(deltaX) >= SWIPE_THRESHOLD_PX &&
      Math.abs(deltaX) > Math.abs(deltaY)
    ) {
      if (deltaX < 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
  };

  return (
    <Card variant="default" padding="md" className="space-y-3">
      {/* Header Kartu Dompet */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <CardTitle className="truncate">Kartu Dompet</CardTitle>
          <Badge variant="neutral" className="font-numeric">
            {activeWallets.length}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {activeWallets.length > 1 && (
            <div className="flex items-center gap-1 mr-1">
              <Button
                variant="secondary"
                size="icon"
                className="h-7 w-7"
                disabled={safeIndex <= 0}
                onClick={handlePrev}
                aria-label="Kartu dompet sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                className="h-7 w-7"
                disabled={safeIndex >= maxIndex}
                onClick={handleNext}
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

      {/* Controlled Carousel Slider di dalam Recessed Cool Mint-Slate Slot */}
      {activeWallets.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-6 px-4 rounded-xl bg-surface-slot border border-border-subtle">
          <div className="w-11 h-11 rounded-2xl bg-surface border border-border-subtle flex items-center justify-center text-muted mb-2.5">
            <WalletIcon className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-bold text-primary">
            Belum ada dompet aktif
          </p>
          <p className="text-xs text-muted mt-1 max-w-xs">
            Buat dompet IDR atau USD pertamamu untuk menampilkannya di sini.
          </p>
          <Link to="/wallets" className="mt-3">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Tambah Dompet
            </Button>
          </Link>
        </div>
      ) : (
        <div className="rounded-xl bg-surface-slot border border-border-subtle p-2.5 sm:p-3">
          <div
            className={[
              'space-y-3 w-full',
              isFullWidth ? 'max-w-xl mx-auto' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <div
              className="overflow-hidden"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <motion.div
                className="flex will-change-transform"
                animate={{ x: `-${safeIndex * 100}%` }}
                transition={SPRING_CAROUSEL}
              >
                {activeWallets.map((wallet) => (
                  <div key={wallet.id} className="w-full shrink-0 px-0.5 pb-1">
                    <motion.div
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.985 }}
                      transition={{ duration: 0.16 }}
                    >
                      <Link
                        to="/wallets"
                        className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <WalletVisualCard wallet={wallet} size="hero" />
                      </Link>
                    </motion.div>
                  </div>
                ))}
              </motion.div>
            </div>

            {activeWallets.length > 1 && (
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div
                  className="flex items-center gap-1.5"
                  role="tablist"
                  aria-label="Pilih kartu dompet"
                >
                  {activeWallets.map((wallet, idx) => {
                    const isActive = idx === safeIndex;
                    return (
                      <button
                        key={wallet.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Tampilkan kartu ${wallet.name}`}
                        onClick={() => setActiveIndex(idx)}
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
                  {safeIndex + 1} / {activeWallets.length}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
