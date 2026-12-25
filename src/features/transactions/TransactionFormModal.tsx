import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowLeftRight, Calculator, RefreshCw } from 'lucide-react';
import { useToast } from '../../app/ToastProvider';
import {
  Badge,
  Button,
  CategoryIcon,
  CurrencyInput,
  Input,
  Modal,
  Select,
} from '../../components/ui';
import {
  convertCurrency,
  DEFAULT_USD_TO_IDR_RATE,
  formatCurrency,
  formatExchangeRate,
  formatIDR,
  roundMoney,
} from '../../lib/currency';
import { emitDataChanged } from '../../lib/dataEvents';
import { getTodayDateString } from '../../lib/date';
import {
  fetchLiveUsdToIdrRate,
  getExchangeRateSourceLabel,
  type LiveExchangeRateResult,
} from '../../lib/exchangeRate';
import { useRepository } from '../../repositories/RepositoryContext';
import {
  createTransactionWithGamification,
  updateTransaction,
} from '../../services/transactionService';
import type {
  Category,
  CreateTransactionDTO,
  Transaction,
  TransactionType,
  Wallet,
} from '../../types';

export interface TransactionFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction?: Transaction | null;
  defaultType?: TransactionType;
  defaultDate?: string;
  defaultWalletId?: string;
  onSaved?: (saved: Transaction) => void | Promise<void>;
}

const TX_TYPE_TABS: { value: TransactionType; label: string }[] = [
  { value: 'expense', label: 'Pengeluaran' },
  { value: 'income', label: 'Pemasukan' },
  { value: 'transfer', label: 'Transfer' },
];

export function TransactionFormModal({
  isOpen,
  onClose,
  transaction = null,
  defaultType = 'expense',
  defaultDate,
  defaultWalletId,
  onSaved,
}: TransactionFormModalProps) {
  const repository = useRepository();
  const { showToast, showBadgeToast } = useToast();
  const isEditing = Boolean(transaction);

  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [savedPrefRate, setSavedPrefRate] = useState<number>(
    DEFAULT_USD_TO_IDR_RATE,
  );
  const [liveRateInfo, setLiveRateInfo] =
    useState<LiveExchangeRateResult | null>(null);
  const [isLoadingLiveRate, setIsLoadingLiveRate] = useState(false);
  const [isLoadingMeta, setIsLoadingMeta] = useState(false);

  const [type, setType] = useState<TransactionType>(defaultType);
  const [walletId, setWalletId] = useState('');
  const [destinationWalletId, setDestinationWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState<number | null>(null);
  const [destinationAmount, setDestinationAmount] = useState<number | null>(
    null,
  );
  const [hasManualDestAmount, setHasManualDestAmount] = useState(false);
  const [transactionDate, setTransactionDate] = useState(getTodayDateString());
  const [note, setNote] = useState('');

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setIsLoadingMeta(true);
    setErrorMessage(null);
    setLiveRateInfo(null);

    async function loadFormContext() {
      try {
        const [allWallets, allCategories, prefs] = await Promise.all([
          repository.wallets.getAll(true),
          repository.categories.getAll(),
          repository.preferences.get(),
        ]);

        if (!isMounted) return;

        const selectableWallets = allWallets.filter(
          (w) =>
            !w.is_archived ||
            w.id === transaction?.wallet_id ||
            w.id === transaction?.destination_wallet_id,
        );

        const prefRate = prefs.usd_to_idr_rate || DEFAULT_USD_TO_IDR_RATE;
        setWallets(selectableWallets);
        setCategories(allCategories);
        setSavedPrefRate(prefRate);

        if (transaction) {
          setType(transaction.type);
          setWalletId(transaction.wallet_id);
          setDestinationWalletId(transaction.destination_wallet_id ?? '');
          setCategoryId(transaction.category_id ?? '');
          setAmount(transaction.amount);
          setDestinationAmount(transaction.destination_amount);
          setHasManualDestAmount(true);
          setTransactionDate(transaction.transaction_date);
          setNote(transaction.note ?? '');
        } else {
          const initialSource =
            selectableWallets.find((w) => w.id === defaultWalletId)?.id ??
            selectableWallets[0]?.id ??
            '';
          const initialDest =
            selectableWallets.find((w) => w.id !== initialSource)?.id ?? '';

          setType(defaultType);
          setWalletId(initialSource);
          setDestinationWalletId(initialDest);
          setCategoryId('');
          setAmount(null);
          setDestinationAmount(null);
          setHasManualDestAmount(false);
          setTransactionDate(defaultDate ?? getTodayDateString());
          setNote('');
        }

        // Ambil kurs live USD -> IDR di latar belakang (dengan cache 3 jam & fallback aman)
        setIsLoadingLiveRate(true);
        fetchLiveUsdToIdrRate({ fallbackRate: prefRate })
          .then((result) => {
            if (isMounted) {
              setLiveRateInfo(result);
            }
          })
          .finally(() => {
            if (isMounted) {
              setIsLoadingLiveRate(false);
            }
          });
      } catch (err) {
        if (!isMounted) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Gagal memuat data dompet dan kategori.',
        );
      } finally {
        if (isMounted) {
          setIsLoadingMeta(false);
        }
      }
    }

    void loadFormContext();

    return () => {
      isMounted = false;
    };
  }, [
    isOpen,
    transaction,
    defaultType,
    defaultDate,
    defaultWalletId,
    repository,
  ]);

  const sourceWallet = useMemo(
    () => wallets.find((w) => w.id === walletId) ?? null,
    [wallets, walletId],
  );

  const destinationWallet = useMemo(
    () => wallets.find((w) => w.id === destinationWalletId) ?? null,
    [wallets, destinationWalletId],
  );

  const isCrossCurrencyTransfer = Boolean(
    type === 'transfer' &&
      sourceWallet &&
      destinationWallet &&
      sourceWallet.currency !== destinationWallet.currency,
  );

  const activeTransferRate = liveRateInfo?.rate ?? savedPrefRate;

  // Hitung estimasi otomatis nominal tujuan saat transfer lintas mata uang
  useEffect(() => {
    if (!isCrossCurrencyTransfer || !sourceWallet || !destinationWallet) return;
    if (hasManualDestAmount) return;

    if (amount === null || !Number.isFinite(amount) || amount <= 0) {
      setDestinationAmount(null);
      return;
    }

    const estimated = roundMoney(
      convertCurrency(
        amount,
        sourceWallet.currency,
        destinationWallet.currency,
        activeTransferRate,
      ),
    );
    setDestinationAmount(
      destinationWallet.currency === 'IDR' ? Math.round(estimated) : estimated,
    );
  }, [
    amount,
    isCrossCurrencyTransfer,
    sourceWallet,
    destinationWallet,
    activeTransferRate,
    hasManualDestAmount,
  ]);

  const groupedCategories = useMemo(() => {
    if (type === 'transfer') return [];
    const parents = categories.filter(
      (c) => c.parent_id === null && c.type === type,
    );
    const childrenMap = new Map<string, Category[]>();
    for (const cat of categories) {
      if (cat.parent_id !== null && cat.type === type) {
        const list = childrenMap.get(cat.parent_id) ?? [];
        list.push(cat);
        childrenMap.set(cat.parent_id, list);
      }
    }
    return parents.map((parent) => ({
      parent,
      children: childrenMap.get(parent.id) ?? [],
    }));
  }, [categories, type]);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? null,
    [categories, categoryId],
  );

  const impliedExchangeRateLabel = useMemo(() => {
    if (!isCrossCurrencyTransfer || !sourceWallet || !destinationWallet) {
      return null;
    }
    if (
      amount === null ||
      destinationAmount === null ||
      amount <= 0 ||
      destinationAmount <= 0
    ) {
      return null;
    }

    const idrPerUsd =
      sourceWallet.currency === 'IDR'
        ? amount / destinationAmount
        : destinationAmount / amount;
    if (!Number.isFinite(idrPerUsd) || idrPerUsd <= 0) return null;
    return `Kurs efektif transaksi: 1 USD ≈ ${formatIDR(Math.round(idrPerUsd))}`;
  }, [
    isCrossCurrencyTransfer,
    sourceWallet,
    destinationWallet,
    amount,
    destinationAmount,
  ]);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setErrorMessage(null);

    if (nextType === 'transfer') {
      if (!destinationWalletId || destinationWalletId === walletId) {
        const alternative = wallets.find((w) => w.id !== walletId);
        setDestinationWalletId(alternative?.id ?? '');
      }
      setHasManualDestAmount(false);
    } else if (categoryId) {
      const currentCat = categories.find((c) => c.id === categoryId);
      if (currentCat && currentCat.type !== nextType) {
        setCategoryId('');
      }
    }
  };

  const handleSourceWalletChange = (nextWalletId: string) => {
    setWalletId(nextWalletId);
    if (type === 'transfer' && nextWalletId === destinationWalletId) {
      const alternative = wallets.find((w) => w.id !== nextWalletId);
      setDestinationWalletId(alternative?.id ?? '');
    }
    setHasManualDestAmount(false);
  };

  const handleDestWalletChange = (nextDestId: string) => {
    setDestinationWalletId(nextDestId);
    setHasManualDestAmount(false);
  };

  const handleSwapTransferWallets = () => {
    if (!walletId || !destinationWalletId) return;
    const prevSource = walletId;
    const prevDest = destinationWalletId;
    setWalletId(prevDest);
    setDestinationWalletId(prevSource);
    setHasManualDestAmount(false);
  };

  const handleApplyEstimatedRate = () => {
    if (!sourceWallet || !destinationWallet) return;
    if (amount === null || amount <= 0) return;

    const estimated = roundMoney(
      convertCurrency(
        amount,
        sourceWallet.currency,
        destinationWallet.currency,
        activeTransferRate,
      ),
    );
    setHasManualDestAmount(false);
    setDestinationAmount(
      destinationWallet.currency === 'IDR' ? Math.round(estimated) : estimated,
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (amount === null || !Number.isFinite(amount) || amount <= 0) {
      setErrorMessage('Masukkan nominal transaksi yang lebih besar dari 0.');
      return;
    }

    if (!walletId) {
      setErrorMessage('Pilih dompet terlebih dahulu.');
      return;
    }

    let dto: CreateTransactionDTO;

    if (type === 'transfer') {
      if (!destinationWalletId) {
        setErrorMessage('Pilih dompet tujuan untuk transaksi transfer.');
        return;
      }
      if (destinationWalletId === walletId) {
        setErrorMessage('Dompet tujuan tidak boleh sama dengan dompet asal.');
        return;
      }

      const resolvedDestAmount = isCrossCurrencyTransfer
        ? destinationAmount
        : amount;

      if (
        resolvedDestAmount === null ||
        !Number.isFinite(resolvedDestAmount) ||
        resolvedDestAmount <= 0
      ) {
        setErrorMessage(
          'Masukkan nominal masuk ke dompet tujuan yang lebih besar dari 0.',
        );
        return;
      }

      dto = {
        type: 'transfer',
        wallet_id: walletId,
        destination_wallet_id: destinationWalletId,
        amount,
        destination_amount: resolvedDestAmount,
        transaction_date: transactionDate,
        note: note.trim() ? note.trim() : null,
      };
    } else {
      dto = {
        type,
        wallet_id: walletId,
        category_id: categoryId || null,
        amount,
        transaction_date: transactionDate,
        note: note.trim() ? note.trim() : null,
      };
    }

    setIsSubmitting(true);
    try {
      let saved: Transaction;
      if (transaction) {
        saved = await updateTransaction(repository, transaction.id, dto);
        showToast({
          title: 'Transaksi diperbarui',
          description: 'Saldo dompet telah otomatis disesuaikan ulang.',
          variant: 'success',
        });
      } else {
        const result = await createTransactionWithGamification(repository, dto);
        saved = result.transaction;
        showToast({
          title: 'Transaksi tersimpan',
          description:
            result.gamification?.xpAdded && result.gamification.xpAdded > 0
              ? `Check-in tercatat (+${result.gamification.xpAdded} XP).`
              : 'Saldo dompet telah otomatis diperbarui.',
          variant: 'success',
        });

        for (const badge of result.gamification?.newlyUnlockedBadges ?? []) {
          showBadgeToast(badge.name, badge.xp_reward);
        }
      }

      emitDataChanged('transactions');
      if (onSaved) {
        await onSaved(saved);
      }
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menyimpan transaksi.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const canTransfer = wallets.length >= 2;
  const sourceCurrency = sourceWallet?.currency ?? 'IDR';

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title={isEditing ? 'Edit Transaksi' : 'Catat Transaksi'}
      description={
        isEditing
          ? 'Saldo dompet akan otomatis disesuaikan ulang setelah disimpan.'
          : 'Catat pemasukan, pengeluaran, atau transfer antar dompet IDR & USD.'
      }
      size="md"
    >
      {isLoadingMeta ? (
        <div className="space-y-3 py-2">
          <div className="h-10 rounded-full bg-surface-elevated animate-pulse" />
          <div className="h-11 rounded-xl bg-surface-elevated animate-pulse" />
          <div className="h-11 rounded-xl bg-surface-elevated animate-pulse" />
          <div className="h-11 rounded-xl bg-surface-elevated animate-pulse" />
        </div>
      ) : wallets.length === 0 ? (
        <div className="py-4 text-center space-y-3">
          <p className="text-sm font-semibold text-primary">
            Belum ada dompet aktif
          </p>
          <p className="text-xs text-secondary">
            Buat minimal 1 dompet terlebih dahulu di halaman Dompet sebelum
            mencatat transaksi.
          </p>
          <Button variant="primary" onClick={onClose}>
            Tutup
          </Button>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {/* 3 Tab Tipe Transaksi */}
          <div
            role="tablist"
            aria-label="Jenis transaksi"
            className="grid grid-cols-3 gap-1 p-1 rounded-full bg-surface-elevated border border-border-subtle"
          >
            {TX_TYPE_TABS.map((tab) => {
              const active = type === tab.value;
              const activeAccent =
                tab.value === 'income'
                  ? 'text-income'
                  : tab.value === 'expense'
                    ? 'text-expense'
                    : 'text-transfer';

              return (
                <button
                  key={tab.value}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => handleTypeChange(tab.value)}
                  className={[
                    'h-9 rounded-full text-xs sm:text-sm transition-all cursor-pointer',
                    active
                      ? `bg-surface ${activeAccent} border-[1.5px] border-border-strong shadow-[var(--shadow-neo)] font-bold`
                      : 'text-secondary hover:text-primary font-medium border-[1.5px] border-transparent',
                  ].join(' ')}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl bg-expense-soft border border-expense/40 px-3.5 py-2.5 text-xs font-medium text-expense"
            >
              {errorMessage}
            </div>
          )}

          {type === 'transfer' && !canTransfer ? (
            <div className="rounded-xl bg-streak-soft border border-streak/40 p-3.5 text-xs text-primary leading-relaxed">
              Transaksi transfer membutuhkan minimal{' '}
              <span className="font-bold">2 dompet aktif</span>. Tambahkan
              dompet lain di halaman Dompet terlebih dahulu.
            </div>
          ) : (
            <>
              {/* Pemilihan Dompet */}
              {type === 'transfer' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2 items-end">
                    <Select
                      label="Dompet Asal"
                      value={walletId}
                      onChange={(e) => handleSourceWalletChange(e.target.value)}
                    >
                      {wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({w.currency}) —{' '}
                          {formatCurrency(w.current_balance, w.currency)}
                        </option>
                      ))}
                    </Select>

                    <Button
                      variant="secondary"
                      size="icon"
                      onClick={handleSwapTransferWallets}
                      aria-label="Tukar dompet asal dan tujuan"
                      title="Tukar dompet asal dan tujuan"
                      className="h-11 w-full sm:w-11 shrink-0"
                    >
                      <ArrowLeftRight className="h-4 w-4" />
                    </Button>

                    <Select
                      label="Dompet Tujuan"
                      value={destinationWalletId}
                      onChange={(e) => handleDestWalletChange(e.target.value)}
                    >
                      <option value="" disabled>
                        Pilih dompet tujuan
                      </option>
                      {wallets.map((w) => (
                        <option
                          key={w.id}
                          value={w.id}
                          disabled={w.id === walletId}
                        >
                          {w.name} ({w.currency}) —{' '}
                          {formatCurrency(w.current_balance, w.currency)}
                        </option>
                      ))}
                    </Select>
                  </div>

                  {isCrossCurrencyTransfer &&
                    sourceWallet &&
                    destinationWallet && (
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-transfer-soft border border-transfer/30">
                        <div className="flex items-center gap-2">
                          <Badge variant="transfer" mono>
                            {sourceWallet.currency} →{' '}
                            {destinationWallet.currency}
                          </Badge>
                          <span className="text-xs font-medium text-primary">
                            {liveRateInfo && liveRateInfo.source !== 'fallback'
                              ? `Kurs Live (${getExchangeRateSourceLabel(liveRateInfo.source)})`
                              : isLoadingLiveRate
                                ? 'Memuat kurs live...'
                                : 'Kurs Tersimpan'}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono font-numeric text-secondary">
                          {formatExchangeRate(activeTransferRate)}
                        </span>
                      </div>
                    )}
                </div>
              ) : (
                <Select
                  label="Dompet"
                  value={walletId}
                  onChange={(e) => handleSourceWalletChange(e.target.value)}
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.currency}) —{' '}
                      {formatCurrency(w.current_balance, w.currency)}
                    </option>
                  ))}
                </Select>
              )}

              {/* Nominal Utama (+ Nominal Tujuan jika Transfer Lintas Kurs) */}
              <div className="space-y-3">
                <CurrencyInput
                  label={
                    type === 'transfer'
                      ? `Nominal Keluar (${sourceCurrency})`
                      : `Nominal (${sourceCurrency})`
                  }
                  currency={sourceCurrency}
                  value={amount}
                  onValueChange={setAmount}
                  required
                  autoFocus
                />

                {type === 'transfer' &&
                  isCrossCurrencyTransfer &&
                  destinationWallet && (
                    <div className="space-y-2 p-3 rounded-xl bg-surface-elevated border border-border-subtle">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-secondary flex items-center gap-1.5">
                          <Calculator className="h-3.5 w-3.5 text-transfer" />
                          Nominal Masuk ({destinationWallet.currency})
                        </span>
                        <button
                          type="button"
                          onClick={handleApplyEstimatedRate}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline cursor-pointer"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Ikuti kurs{' '}
                          {liveRateInfo && liveRateInfo.source !== 'fallback'
                            ? 'live'
                            : 'otomatis'}
                        </button>
                      </div>

                      <CurrencyInput
                        aria-label={`Nominal masuk (${destinationWallet.currency})`}
                        currency={destinationWallet.currency}
                        value={destinationAmount}
                        onValueChange={(nextVal) => {
                          setHasManualDestAmount(true);
                          setDestinationAmount(nextVal);
                        }}
                        required
                      />

                      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-secondary">
                        {impliedExchangeRateLabel ? (
                          <span className="font-mono font-medium font-numeric">
                            {impliedExchangeRateLabel}
                          </span>
                        ) : (
                          <span>
                            Terisi otomatis sesuai kurs, tetap bisa diedit manual.
                          </span>
                        )}
                        {hasManualDestAmount && (
                          <span className="text-muted font-medium">
                            (Diedit manual)
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                {type === 'transfer' &&
                  !isCrossCurrencyTransfer &&
                  sourceWallet &&
                  destinationWallet && (
                    <p className="text-xs text-muted">
                      Mata uang sama ({sourceWallet.currency}) — nominal masuk
                      ke{' '}
                      <span className="font-semibold text-secondary">
                        {destinationWallet.name}
                      </span>{' '}
                      otomatis sama dengan nominal keluar.
                    </p>
                  )}
              </div>

              {/* Kategori (khusus Pemasukan & Pengeluaran) */}
              {type !== 'transfer' && (
                <div className="flex items-end gap-2.5">
                  <div className="pb-0.5 shrink-0">
                    <CategoryIcon
                      iconName={selectedCategory?.icon ?? 'tag'}
                      color={selectedCategory?.color ?? '#647A6F'}
                      size="md"
                    />
                  </div>
                  <Select
                    label="Kategori"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                  >
                    <option value="">— Tanpa Kategori —</option>
                    {groupedCategories.map(({ parent, children }) => (
                      <optgroup key={parent.id} label={parent.name}>
                        <option value={parent.id}>{parent.name} (Induk)</option>
                        {children.map((child) => (
                          <option key={child.id} value={child.id}>
                            ↳ {child.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </Select>
                </div>
              )}

              {/* Tanggal & Catatan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Tanggal"
                  type="date"
                  value={transactionDate}
                  onChange={(e) => setTransactionDate(e.target.value)}
                  required
                  className="font-numeric"
                />

                <Input
                  label="Catatan (Opsional)"
                  placeholder="Mis. Makan siang, top up USD..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={160}
                />
              </div>
            </>
          )}

          <div className="pt-3 border-t border-border-subtle flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              disabled={type === 'transfer' && !canTransfer}
            >
              {isEditing ? 'Simpan Perubahan' : 'Simpan Transaksi'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
