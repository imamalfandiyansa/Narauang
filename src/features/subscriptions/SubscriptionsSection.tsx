import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import { useToast } from '../../app/ToastProvider';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Modal,
  SPRING_SNAPPY,
  StaggerItem,
} from '../../components/ui';
import { formatCurrency, formatIDR, formatUSD } from '../../lib/currency';
import { emitDataChanged, subscribeDataChanged } from '../../lib/dataEvents';
import { formatDisplayDate } from '../../lib/date';
import { getPageCache, setPageCache } from '../../lib/pageCache';
import { useRepository } from '../../repositories/RepositoryContext';
import { recordTransactionCheckin } from '../../services/gamificationService';
import {
  BILLING_CYCLE_SUFFIXES,
  calculateSubscriptionMonthlySummary,
  getSubscriptionPaymentLock,
  sortSubscriptionsByNextBillingDate,
} from '../../services/subscriptionService';
import type {
  Category,
  RecordSubscriptionPaymentInput,
  Subscription,
  Wallet,
} from '../../types';
import { useAuth } from '../auth/AuthContext';
import { SubscriptionCard } from './SubscriptionCard';
import {
  SubscriptionFormModal,
  type SubscriptionFormSubmitPayload,
} from './SubscriptionFormModal';
import { SubscriptionPaymentModal } from './SubscriptionPaymentModal';

type SubscriptionFilterTab = 'active' | 'paused' | 'all';

interface SubscriptionsCachePayload {
  subscriptions: Subscription[];
  wallets: Wallet[];
  categories: Category[];
}

export interface SubscriptionsSectionProps {
  initialWallets?: Wallet[];
}

export function SubscriptionsSection({
  initialWallets = [],
}: SubscriptionsSectionProps) {
  const repository = useRepository();
  const { user } = useAuth();
  const { showToast, showBadgeToast } = useToast();

  const cacheScope = `${repository.mode}:${user?.id ?? 'anon'}`;
  const initialCached = getPageCache<SubscriptionsCachePayload>(
    cacheScope,
    'subscriptions',
  );

  const [subscriptions, setSubscriptions] = useState<Subscription[]>(
    () => initialCached?.subscriptions ?? [],
  );
  const [wallets, setWallets] = useState<Wallet[]>(
    () => initialCached?.wallets ?? initialWallets,
  );
  const [categories, setCategories] = useState<Category[]>(
    () => initialCached?.categories ?? [],
  );
  const [isLoading, setIsLoading] = useState(!initialCached);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] =
    useState<SubscriptionFilterTab>('active');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [payingSub, setPayingSub] = useState<Subscription | null>(null);
  const [deletingSub, setDeletingSub] = useState<Subscription | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const hasLoadedOnceRef = useRef(Boolean(initialCached));

  const loadSubscriptions = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!options?.silent && !hasLoadedOnceRef.current) {
        setIsLoading(true);
      }
      setErrorMessage(null);
      try {
        const [subList, walletList, categoryList] = await Promise.all([
          repository.subscriptions.list(),
          repository.wallets.getAll(true),
          repository.categories.getAll(),
        ]);

        setSubscriptions(subList);
        setWallets(walletList);
        setCategories(categoryList);
        hasLoadedOnceRef.current = true;
        setPageCache<SubscriptionsCachePayload>(cacheScope, 'subscriptions', {
          subscriptions: subList,
          wallets: walletList,
          categories: categoryList,
        });
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Gagal memuat daftar langganan.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [repository, cacheScope],
  );

  useEffect(() => {
    void loadSubscriptions({ silent: hasLoadedOnceRef.current });
  }, [loadSubscriptions]);

  useEffect(() => {
    return subscribeDataChanged((domain) => {
      if (
        domain === 'subscriptions' ||
        domain === 'wallets' ||
        domain === 'categories' ||
        domain === 'transactions' ||
        domain === 'all'
      ) {
        void loadSubscriptions({ silent: true });
      }
    });
  }, [loadSubscriptions]);

  const walletMap = useMemo(
    () => new Map(wallets.map((w) => [w.id, w])),
    [wallets],
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const summary = useMemo(
    () => calculateSubscriptionMonthlySummary(subscriptions),
    [subscriptions],
  );

  const filteredSubscriptions = useMemo(() => {
    const filtered =
      statusFilter === 'all'
        ? subscriptions
        : subscriptions.filter((sub) => sub.status === statusFilter);
    return sortSubscriptionsByNextBillingDate(filtered);
  }, [subscriptions, statusFilter]);

  const handleOpenCreate = () => {
    setEditingSub(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (sub: Subscription) => {
    setEditingSub(sub);
    setIsFormOpen(true);
  };

  const handleOpenRecordPayment = (sub: Subscription) => {
    const paymentLock = getSubscriptionPaymentLock(sub);
    if (!paymentLock.canRecordPayment) return;
    setPayingSub(sub);
  };

  const handleFormSubmit = async (payload: SubscriptionFormSubmitPayload) => {
    if (payload.mode === 'create') {
      await repository.subscriptions.create(payload.input);
      showToast({
        title: 'Langganan ditambahkan',
        description: `"${payload.input.name}" dijadwalkan untuk ${formatDisplayDate(payload.input.next_billing_date)}.`,
        variant: 'success',
      });
    } else {
      await repository.subscriptions.update(payload.id, payload.input);
      showToast({
        title: 'Langganan diperbarui',
        description: 'Perubahan jadwal langganan berhasil disimpan.',
        variant: 'success',
      });
    }
    await loadSubscriptions({ silent: true });
  };

  const handleToggleStatus = async (sub: Subscription) => {
    setIsMutating(true);
    setErrorMessage(null);
    try {
      const nextStatus = sub.status === 'active' ? 'paused' : 'active';
      await repository.subscriptions.update(sub.id, { status: nextStatus });
      showToast({
        title:
          nextStatus === 'paused'
            ? 'Langganan dijeda'
            : 'Langganan diaktifkan kembali',
        description:
          nextStatus === 'paused'
            ? `"${sub.name}" sementara tidak dihitung dalam estimasi rutin bulanan.`
            : `"${sub.name}" kembali aktif di daftar tagihan & kalender.`,
        variant: 'info',
      });
      await loadSubscriptions({ silent: true });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Gagal memperbarui status langganan.',
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleRecordPayment = async (input: RecordSubscriptionPaymentInput) => {
    const targetName = payingSub?.name ?? 'Langganan';
    const result = await repository.subscriptions.recordPayment(input);

    // Sinkronisasi check-in & badge gamifikasi karena transaksi pengeluaran baru saja dibuat
    try {
      const gamiResult = await recordTransactionCheckin(repository);
      for (const badge of gamiResult.newlyUnlockedBadges) {
        showBadgeToast(badge.name, badge.xp_reward);
      }
      emitDataChanged('gamification');
    } catch {
      // Jangan gagalkan pembayaran jika evaluasi gamifikasi terkendala sementara
    }

    showToast({
      title: 'Pembayaran langganan tercatat',
      description: `${targetName} dicatat sebagai pengeluaran. Tagihan berikutnya: ${formatDisplayDate(result.subscription.next_billing_date)}.`,
      variant: 'success',
    });

    await loadSubscriptions({ silent: true });
  };

  const handleConfirmDelete = async () => {
    if (!deletingSub) return;
    setIsMutating(true);
    setErrorMessage(null);
    try {
      const targetName = deletingSub.name;
      await repository.subscriptions.delete(deletingSub.id);
      setDeletingSub(null);
      showToast({
        title: 'Langganan dihapus',
        description: `Jadwal "${targetName}" telah dihapus. Riwayat transaksi pembayaran sebelumnya tetap aman.`,
        variant: 'info',
      });
      await loadSubscriptions({ silent: true });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menghapus langganan.',
      );
    } finally {
      setIsMutating(false);
    }
  };

  const FILTER_TABS: {
    value: SubscriptionFilterTab;
    label: string;
    count: number;
  }[] = [
    { value: 'active', label: 'Aktif', count: summary.activeCount },
    { value: 'paused', label: 'Dijeda', count: summary.pausedCount },
    { value: 'all', label: 'Semua', count: summary.totalCount },
  ];

  return (
    <div className="space-y-5">
      {/* 2 Kartu Ringkasan Dual-Currency: Estimasi Rutin / Bulan (IDR & USD) */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-36 rounded-2xl bg-surface-elevated animate-pulse" />
          <div className="h-36 rounded-2xl bg-surface-elevated animate-pulse" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Kartu IDR */}
          <Card variant="accent">
            <CardHeader className="mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-surface/20 flex items-center justify-center shrink-0">
                  <Repeat className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider opacity-90 truncate">
                  Estimasi Rutin / Bulan (IDR)
                </span>
              </div>
              <Badge
                variant="neutral"
                mono
                className="bg-surface/90 text-primary border-border-strong shrink-0"
              >
                IDR
              </Badge>
            </CardHeader>

            <p className="text-2xl sm:text-3xl font-bold font-numeric tracking-tight">
              {formatIDR(summary.idrMonthly)}
            </p>

            <p className="text-xs font-medium opacity-85 mt-2 font-numeric">
              {summary.idrActiveCount} langganan aktif (IDR)
              {summary.activeCount > 0 && summary.usdActiveCount > 0
                ? ` · ${summary.activeCount} total aktif`
                : ''}
            </p>
          </Card>

          {/* Kartu USD */}
          <Card variant="default">
            <CardHeader className="mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-transfer-soft text-transfer border border-transfer/30 flex items-center justify-center shrink-0">
                  <Repeat className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider text-muted truncate">
                  Estimasi Rutin / Bulan (USD)
                </span>
              </div>
              <Badge variant="transfer" mono className="shrink-0">
                USD
              </Badge>
            </CardHeader>

            <p className="text-2xl sm:text-3xl font-bold font-numeric tracking-tight text-primary">
              {formatUSD(summary.usdMonthly)}
            </p>

            <p className="text-xs font-medium text-muted mt-2 font-numeric">
              {summary.usdActiveCount} langganan aktif (USD)
              {summary.pausedCount > 0
                ? ` · ${summary.pausedCount} dijeda`
                : ''}
            </p>
          </Card>
        </div>
      )}

      {/* Notifikasi Error */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl bg-expense-soft border border-expense/40 px-4 py-3 text-xs sm:text-sm font-medium text-expense flex items-center justify-between gap-3"
        >
          <span>{errorMessage}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void loadSubscriptions()}
          >
            Muat Ulang
          </Button>
        </div>
      )}

      {/* Toolbar: Filter Status & Tombol + Tambah Langganan */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter status langganan"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-surface-elevated border border-border-subtle self-start"
        >
          {FILTER_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.value)}
                className={[
                  'relative px-3.5 py-1.5 rounded-full text-xs sm:text-sm transition-colors inline-flex items-center gap-1.5 cursor-pointer',
                  active
                    ? 'text-primary font-semibold'
                    : 'text-secondary hover:text-primary font-medium',
                ].join(' ')}
              >
                {active && (
                  <motion.span
                    layoutId="subscription-filter-pill"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-surface border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
                <span className="relative z-10 font-numeric text-[11px] px-1.5 rounded-full bg-surface-elevated text-secondary border border-border-subtle">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <Button
          variant="primary"
          size="md"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={handleOpenCreate}
          className="self-start sm:self-auto"
        >
          Tambah Langganan
        </Button>
      </div>

      {/* Daftar Kartu Langganan */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="h-48 rounded-2xl bg-surface-elevated animate-pulse"
            />
          ))}
        </div>
      ) : filteredSubscriptions.length === 0 ? (
        <Card variant="subtle" className="py-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-surface-elevated border border-border-subtle flex items-center justify-center text-muted mx-auto mb-3">
            <Repeat className="h-7 w-7" aria-hidden="true" />
          </div>
          <h3 className="text-base font-bold text-primary">
            {statusFilter === 'active'
              ? 'Belum ada langganan aktif'
              : statusFilter === 'paused'
                ? 'Tidak ada langganan yang dijeda'
                : 'Belum ada langganan tercatat'}
          </h3>
          <p className="text-sm text-secondary mt-1 max-w-md mx-auto">
            {statusFilter === 'paused'
              ? 'Langganan yang kamu jeda sementara akan tampil di sini dan tidak masuk estimasi biaya bulanan.'
              : 'Tambahkan layanan berkala seperti streaming, cloud, AI, atau internet agar estimasi bulanan dan jadwal tagihan terpantau rapi.'}
          </p>
          {statusFilter !== 'paused' && (
            <div className="mt-4">
              <Button
                variant="primary"
                size="md"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={handleOpenCreate}
              >
                Tambah Langganan
              </Button>
            </div>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {filteredSubscriptions.map((sub, idx) => (
            <StaggerItem key={sub.id} index={idx}>
              <SubscriptionCard
                subscription={sub}
                walletMap={walletMap}
                categoryMap={categoryMap}
                onRecordPayment={handleOpenRecordPayment}
                onToggleStatus={(target) => void handleToggleStatus(target)}
                onEdit={handleOpenEdit}
                onDelete={setDeletingSub}
                isBusy={isMutating}
              />
            </StaggerItem>
          ))}
        </div>
      )}

      {/* Modal Tambah / Edit Langganan */}
      <SubscriptionFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        subscription={editingSub}
        wallets={wallets}
        categories={categories}
        onSubmit={handleFormSubmit}
      />

      {/* Modal Catat Bayar Langganan */}
      <SubscriptionPaymentModal
        isOpen={Boolean(payingSub)}
        onClose={() => setPayingSub(null)}
        subscription={payingSub}
        wallets={wallets}
        onSubmit={handleRecordPayment}
      />

      {/* Modal Konfirmasi Hapus Langganan */}
      <Modal
        isOpen={Boolean(deletingSub)}
        onClose={() => {
          if (!isMutating) setDeletingSub(null);
        }}
        title="Hapus Langganan?"
        description={
          deletingSub
            ? `${deletingSub.name} · ${formatCurrency(deletingSub.amount, deletingSub.currency)}${BILLING_CYCLE_SUFFIXES[deletingSub.billing_cycle]}`
            : undefined
        }
        size="sm"
      >
        {deletingSub && (
          <div className="space-y-4">
            <div className="rounded-xl bg-expense-soft border border-expense/40 p-3.5 flex items-start gap-2.5">
              <AlertTriangle
                className="h-4 w-4 text-expense shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="text-xs leading-relaxed text-secondary space-y-1">
                <p className="font-bold text-primary">{deletingSub.name}</p>
                <p>
                  Jadwal langganan ini akan dihapus permanen dari daftar dan
                  Kalender. Riwayat transaksi pembayaran yang pernah dicatat
                  sebelumnya tetap aman di Riwayat Transaksi.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                disabled={isMutating}
                onClick={() => setDeletingSub(null)}
              >
                Batal
              </Button>
              <Button
                variant="danger"
                isLoading={isMutating}
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={() => void handleConfirmDelete()}
              >
                Hapus Langganan
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
