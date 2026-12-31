import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Plus,
  ReceiptText,
  Repeat,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useToast } from '../../app/ToastProvider';
import {
  Badge,
  Button,
  Card,
  CustomDatePicker,
  CustomSelect,
  Input,
  Modal,
  PageTransition,
  SPRING_SNAPPY,
  type CustomSelectOption,
} from '../../components/ui';
import { formatCurrency, formatIDR, formatUSD } from '../../lib/currency';
import { emitDataChanged, subscribeDataChanged } from '../../lib/dataEvents';
import { getPageCache, setPageCache } from '../../lib/pageCache';
import { useRepository } from '../../repositories/RepositoryContext';
import {
  deleteTransaction,
  fetchTransactionsWithRelations,
} from '../../services/transactionService';
import type {
  TransactionType,
  TransactionWithRelations,
  Wallet,
} from '../../types';
import { useAuth } from '../auth/AuthContext';
import { SubscriptionsSection } from '../subscriptions/SubscriptionsSection';
import { TransactionFormModal } from './TransactionFormModal';
import { TransactionList } from './TransactionList';

type TransactionsPageTab = 'history' | 'subscriptions';

interface TransactionsPageCache {
  items: TransactionWithRelations[];
  wallets: Wallet[];
}

type TypeFilterValue = 'all' | TransactionType;

const TYPE_FILTER_OPTIONS: { value: TypeFilterValue; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'expense', label: 'Pengeluaran' },
  { value: 'income', label: 'Pemasukan' },
  { value: 'transfer', label: 'Transfer' },
];

export function TransactionsPage() {
  const repository = useRepository();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab: TransactionsPageTab =
    searchParams.get('tab') === 'subscriptions' ? 'subscriptions' : 'history';

  const cacheScope = `${repository.mode}:${user?.id ?? 'anon'}`;
  const initialCached = getPageCache<TransactionsPageCache>(
    cacheScope,
    'transactions:default',
  );

  const [items, setItems] = useState<TransactionWithRelations[]>(
    () => initialCached?.items ?? [],
  );
  const [wallets, setWallets] = useState<Wallet[]>(
    () => initialCached?.wallets ?? [],
  );
  const [isLoading, setIsLoading] = useState(!initialCached);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilterValue>('all');
  const [walletFilter, setWalletFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modal states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionWithRelations | null>(
    null,
  );
  const [deletingTx, setDeletingTx] = useState<TransactionWithRelations | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const hasLoadedOnceRef = useRef(Boolean(initialCached));

  const loadTransactions = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!options?.silent && !hasLoadedOnceRef.current) {
        setIsLoading(true);
      }
      setErrorMessage(null);
      try {
        const result = await fetchTransactionsWithRelations(repository, {
          type: typeFilter === 'all' ? undefined : typeFilter,
          walletId: walletFilter === 'ALL' ? undefined : walletFilter,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        });
        setItems(result.items);
        setWallets(result.wallets);
        hasLoadedOnceRef.current = true;

        if (
          typeFilter === 'all' &&
          walletFilter === 'ALL' &&
          !startDate &&
          !endDate
        ) {
          setPageCache<TransactionsPageCache>(cacheScope, 'transactions:default', {
            items: result.items,
            wallets: result.wallets,
          });
        }
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Gagal memuat daftar transaksi.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [repository, cacheScope, typeFilter, walletFilter, startDate, endDate],
  );

  useEffect(() => {
    void loadTransactions({ silent: hasLoadedOnceRef.current });
  }, [loadTransactions]);

  useEffect(() => {
    return subscribeDataChanged((domain) => {
      if (
        domain === 'transactions' ||
        domain === 'wallets' ||
        domain === 'categories' ||
        domain === 'subscriptions' ||
        domain === 'all'
      ) {
        void loadTransactions({ silent: true });
      }
    });
  }, [loadTransactions]);

  const handleSelectTab = (nextTab: TransactionsPageTab) => {
    if (nextTab === 'subscriptions') {
      setSearchParams({ tab: 'subscriptions' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  // Pencarian teks kaya di client: cocokkan catatan, nama kategori, kategori induk, & nama dompet
  const filteredTransactions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return items;

    return items.filter((tx) => {
      const haystacks = [
        tx.note ?? '',
        tx.category?.name ?? '',
        tx.parent_category?.name ?? '',
        tx.wallet?.name ?? '',
        tx.destination_wallet?.name ?? '',
      ];
      return haystacks.some((field) => field.toLowerCase().includes(query));
    });
  }, [items, searchQuery]);

  // Ringkasan terpisah per mata uang (IDR & USD tidak pernah digabung mentah)
  const currencySummary = useMemo(() => {
    let idrIncome = 0;
    let idrExpense = 0;
    let usdIncome = 0;
    let usdExpense = 0;
    let hasIdr = false;
    let hasUsd = false;

    for (const tx of filteredTransactions) {
      if (tx.type === 'transfer') continue;
      const cur = tx.wallet?.currency ?? 'IDR';
      if (cur === 'USD') {
        hasUsd = true;
        if (tx.type === 'income') usdIncome += tx.amount;
        else usdExpense += tx.amount;
      } else {
        hasIdr = true;
        if (tx.type === 'income') idrIncome += tx.amount;
        else idrExpense += tx.amount;
      }
    }

    return { idrIncome, idrExpense, usdIncome, usdExpense, hasIdr, hasUsd };
  }, [filteredTransactions]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      typeFilter !== 'all' ||
      walletFilter !== 'ALL' ||
      startDate ||
      endDate,
  );

  const walletFilterOptions = useMemo<CustomSelectOption[]>(
    () => [
      {
        value: 'ALL',
        label: 'Semua Dompet',
        icon: 'wallet-cards',
        color: '#0E7C52',
      },
      ...wallets.map((w) => ({
        value: w.id,
        label: w.name,
        badge: w.is_archived ? `${w.currency} · Arsip` : w.currency,
        description: formatCurrency(w.current_balance, w.currency),
        icon: w.icon,
        color: w.color,
      })),
    ],
    [wallets],
  );

  const handleResetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setWalletFilter('ALL');
    setStartDate('');
    setEndDate('');
  };

  const handleOpenCreate = () => {
    setEditingTx(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (tx: TransactionWithRelations) => {
    setEditingTx(tx);
    setIsFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingTx) return;
    setIsDeleting(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await deleteTransaction(repository, deletingTx.id);
      setDeletingTx(null);
      setStatusMessage(null);
      emitDataChanged('transactions');
      showToast({
        title: 'Transaksi dihapus',
        description: 'Saldo dompet telah otomatis dipulihkan.',
        variant: 'info',
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menghapus transaksi.',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Halaman (tombol + Catat Transaksi terpusat di Top Navbar Desktop & FAB Mobile) */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
          Transaksi
        </h1>
        <p className="text-xs sm:text-sm text-secondary mt-0.5">
          Riwayat pemasukan, pengeluaran, transfer antar dompet, serta jadwal
          langganan berkala IDR &amp; USD.
        </p>
      </div>

      {/* Tab Bar Sliding Pill: Riwayat Transaksi vs Langganan */}
      <div
        role="tablist"
        aria-label="Bagian halaman transaksi"
        className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-surface-elevated border border-border-subtle"
      >
        <button
          role="tab"
          type="button"
          aria-selected={activeTab === 'history'}
          onClick={() => handleSelectTab('history')}
          className={[
            'relative px-4 py-1.5 rounded-full text-xs sm:text-sm transition-colors inline-flex items-center gap-2 cursor-pointer',
            activeTab === 'history'
              ? 'text-primary font-semibold'
              : 'text-secondary hover:text-primary font-medium',
          ].join(' ')}
        >
          {activeTab === 'history' && (
            <motion.span
              layoutId="transactions-tab-pill"
              transition={SPRING_SNAPPY}
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-surface border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]"
            />
          )}
          <ReceiptText
            className="relative z-10 h-3.5 w-3.5"
            aria-hidden="true"
          />
          <span className="relative z-10">Riwayat Transaksi</span>
        </button>

        <button
          role="tab"
          type="button"
          aria-selected={activeTab === 'subscriptions'}
          onClick={() => handleSelectTab('subscriptions')}
          className={[
            'relative px-4 py-1.5 rounded-full text-xs sm:text-sm transition-colors inline-flex items-center gap-2 cursor-pointer',
            activeTab === 'subscriptions'
              ? 'text-primary font-semibold'
              : 'text-secondary hover:text-primary font-medium',
          ].join(' ')}
        >
          {activeTab === 'subscriptions' && (
            <motion.span
              layoutId="transactions-tab-pill"
              transition={SPRING_SNAPPY}
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-surface border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]"
            />
          )}
          <Repeat
            className="relative z-10 h-3.5 w-3.5"
            aria-hidden="true"
          />
          <span className="relative z-10">Langganan</span>
        </button>
      </div>

      {activeTab === 'subscriptions' ? (
        <PageTransition key="transactions-tab-subscriptions">
          <SubscriptionsSection initialWallets={wallets} />
        </PageTransition>
      ) : (
        <PageTransition key="transactions-tab-history" className="space-y-5">
      {/* Panel Pencarian & Filter */}
      <Card variant="default" padding="sm" className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4">
            <Input
              placeholder="Cari catatan, kategori, atau dompet..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftAddon={<Search className="h-4 w-4" />}
            />
          </div>

          <div className="md:col-span-3">
            <CustomSelect
              ariaLabel="Filter dompet"
              sheetTitle="Filter Dompet"
              value={walletFilter}
              onChange={setWalletFilter}
              options={walletFilterOptions}
              selectSize="sm"
              className="h-11"
            />
          </div>

          <div className="md:col-span-5 grid grid-cols-2 gap-2">
            <CustomDatePicker
              label=""
              ariaLabel="Tanggal mulai"
              placeholder="Dari tanggal"
              value={startDate}
              onChange={setStartDate}
              showShortcuts={false}
              allowClear
              compact
            />

            <CustomDatePicker
              label=""
              ariaLabel="Tanggal akhir"
              placeholder="Sampai tanggal"
              value={endDate}
              onChange={setEndDate}
              showShortcuts={false}
              allowClear
              compact
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div
            role="tablist"
            aria-label="Filter jenis transaksi"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-surface-elevated border border-border-subtle"
          >
            {TYPE_FILTER_OPTIONS.map((opt) => {
              const active = typeFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setTypeFilter(opt.value)}
                  className={[
                    'px-3 py-1 rounded-full text-xs transition-all cursor-pointer',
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

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={handleResetFilters}
            >
              Reset Filter
            </Button>
          )}
        </div>
      </Card>

      {/* Strip Ringkasan Arus Kas Terfilter (Terpisah IDR & USD) */}
      {!isLoading && filteredTransactions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral" className="font-numeric">
            {filteredTransactions.length} transaksi
          </Badge>

          {currencySummary.hasIdr && (
            <>
              <Badge variant="income" className="font-numeric">
                IDR +{formatIDR(currencySummary.idrIncome)}
              </Badge>
              <Badge variant="expense" className="font-numeric">
                IDR -{formatIDR(currencySummary.idrExpense)}
              </Badge>
            </>
          )}

          {currencySummary.hasUsd && (
            <>
              <Badge variant="income" className="font-numeric">
                USD +{formatUSD(currencySummary.usdIncome)}
              </Badge>
              <Badge variant="expense" className="font-numeric">
                USD -{formatUSD(currencySummary.usdExpense)}
              </Badge>
            </>
          )}
        </div>
      )}

      {/* Notifikasi Error / Status */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl bg-expense-soft border border-expense/40 px-4 py-3 text-xs sm:text-sm font-medium text-expense flex items-center justify-between gap-3"
        >
          <span>{errorMessage}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void loadTransactions()}
          >
            Muat Ulang
          </Button>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl bg-accent-soft border border-accent/35 px-4 py-2.5 text-xs sm:text-sm font-medium text-primary flex items-center justify-between gap-3"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-semibold text-accent hover:underline cursor-pointer shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Daftar Transaksi */}
      <TransactionList
        transactions={filteredTransactions}
        isLoading={isLoading}
        groupByDate
        onEdit={handleOpenEdit}
        onDelete={setDeletingTx}
        emptyTitle={
          hasActiveFilters
            ? 'Tidak ada transaksi yang cocok'
            : 'Belum ada transaksi tercatat'
        }
        emptyDescription={
          hasActiveFilters
            ? 'Coba ubah kata kunci pencarian, pilihan dompet, atau rentang tanggal filter.'
            : 'Mulai catat pemasukan, pengeluaran, atau transfer pertamamu hari ini.'
        }
        emptyAction={
          hasActiveFilters ? (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={handleResetFilters}
            >
              Reset Filter
            </Button>
          ) : (
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={handleOpenCreate}
            >
              Catat Transaksi
            </Button>
          )
        }
      />
        </PageTransition>
      )}

      {/* Modal Tambah / Edit Transaksi */}
      <TransactionFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        transaction={editingTx}
      />

      {/* Modal Konfirmasi Hapus Transaksi */}
      <Modal
        isOpen={Boolean(deletingTx)}
        onClose={() => {
          if (!isDeleting) setDeletingTx(null);
        }}
        title="Hapus Transaksi?"
        size="sm"
      >
        {deletingTx && (
          <div className="space-y-4">
            <div className="rounded-xl bg-expense-soft border border-expense/40 p-3.5 flex items-start gap-2.5">
              <AlertTriangle
                className="h-4 w-4 text-expense shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="text-xs leading-relaxed text-secondary space-y-1">
                <p className="font-bold text-primary">
                  {deletingTx.type === 'transfer'
                    ? `Transfer ${deletingTx.wallet?.name ?? ''} → ${deletingTx.destination_wallet?.name ?? ''}`
                    : deletingTx.category?.name ?? 'Tanpa Kategori'}
                </p>
                <p className="font-numeric font-semibold text-expense">
                  {formatCurrency(
                    deletingTx.amount,
                    deletingTx.wallet?.currency ?? 'IDR',
                  )}
                  {deletingTx.type === 'transfer' &&
                    deletingTx.destination_amount !== null &&
                    deletingTx.destination_wallet &&
                    deletingTx.destination_wallet.currency !==
                      deletingTx.wallet?.currency &&
                    ` → ${formatCurrency(
                      deletingTx.destination_amount,
                      deletingTx.destination_wallet.currency,
                    )}`}
                </p>
                <p>
                  Menghapus transaksi ini akan otomatis memulihkan saldo dompet
                  yang terpengaruh.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                disabled={isDeleting}
                onClick={() => setDeletingTx(null)}
              >
                Batal
              </Button>
              <Button
                variant="danger"
                isLoading={isDeleting}
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={() => void handleConfirmDelete()}
              >
                Hapus Transaksi
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
