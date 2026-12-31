import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Info, Repeat, Wallet as WalletIcon } from 'lucide-react';
import {
  Button,
  CurrencyInput,
  CustomSelect,
  DatePickerField,
  Input,
  Modal,
  type CustomSelectOption,
} from '../../components/ui';
import { formatCurrency } from '../../lib/currency';
import { getTodayDateString } from '../../lib/date';
import {
  BILLING_CYCLE_LABELS,
  DEFAULT_SUBSCRIPTION_REMINDER_DAYS,
  findDefaultSubscriptionCategoryId,
} from '../../services/subscriptionService';
import type {
  Category,
  CreateSubscriptionInput,
  CurrencyCode,
  Subscription,
  SubscriptionBillingCycle,
  UpdateSubscriptionInput,
  Wallet,
} from '../../types';
import { CategoryPickerField } from '../transactions/CategoryPickerField';

const NO_WALLET_VALUE = '__NO_WALLET__';

export type SubscriptionFormSubmitPayload =
  | { mode: 'create'; input: CreateSubscriptionInput }
  | { mode: 'edit'; id: string; input: UpdateSubscriptionInput };

export interface SubscriptionFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscription: Subscription | null;
  wallets: Wallet[];
  categories: Category[];
  onSubmit: (payload: SubscriptionFormSubmitPayload) => Promise<void>;
}

const CYCLE_OPTIONS: CustomSelectOption[] = [
  {
    value: 'weekly',
    label: BILLING_CYCLE_LABELS.weekly,
    description: 'Berulang setiap 7 hari',
    customIcon: (
      <span className="w-7 h-7 rounded-lg bg-subscription-soft text-subscription border border-subscription/30 flex items-center justify-center">
        <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    ),
  },
  {
    value: 'monthly',
    label: BILLING_CYCLE_LABELS.monthly,
    description: 'Berulang setiap 1 bulan',
    customIcon: (
      <span className="w-7 h-7 rounded-lg bg-subscription-soft text-subscription border border-subscription/30 flex items-center justify-center">
        <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    ),
  },
  {
    value: 'yearly',
    label: BILLING_CYCLE_LABELS.yearly,
    description: 'Berulang setiap 1 tahun',
    customIcon: (
      <span className="w-7 h-7 rounded-lg bg-subscription-soft text-subscription border border-subscription/30 flex items-center justify-center">
        <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    ),
  },
];

export function SubscriptionFormModal({
  isOpen,
  onClose,
  subscription,
  wallets,
  categories,
  onSubmit,
}: SubscriptionFormModalProps) {
  const isEditing = Boolean(subscription);

  const [name, setName] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('IDR');
  const [amount, setAmount] = useState<number | null>(null);
  const [billingCycle, setBillingCycle] =
    useState<SubscriptionBillingCycle>('monthly');
  const [nextBillingDate, setNextBillingDate] = useState<string>(
    getTodayDateString(),
  );
  const [walletId, setWalletId] = useState<string>(NO_WALLET_VALUE);
  const [categoryId, setCategoryId] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const matchingWallets = useMemo(
    () =>
      wallets.filter(
        (w) =>
          w.currency === currency &&
          (!w.is_archived || w.id === subscription?.wallet_id),
      ),
    [wallets, currency, subscription?.wallet_id],
  );

  const walletOptions = useMemo<CustomSelectOption[]>(() => {
    const options: CustomSelectOption[] = matchingWallets.map((w) => ({
      value: w.id,
      label: w.name,
      badge: w.is_archived ? `${w.currency} · Arsip` : w.currency,
      description: formatCurrency(w.current_balance, w.currency),
      icon: w.icon,
      color: w.color,
    }));

    options.push({
      value: NO_WALLET_VALUE,
      label: 'Pilih nanti saat bayar',
      description: 'Tanpa dompet default untuk sementara',
      customIcon: (
        <span className="w-7 h-7 rounded-lg bg-surface-elevated border border-border-subtle text-muted flex items-center justify-center">
          <WalletIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      ),
    });

    return options;
  }, [matchingWallets]);

  useEffect(() => {
    if (!isOpen) return;

    if (subscription) {
      setName(subscription.name);
      setCurrency(subscription.currency);
      setAmount(subscription.amount);
      setBillingCycle(subscription.billing_cycle);
      setNextBillingDate(subscription.next_billing_date);
      const validWallet = wallets.some(
        (w) =>
          w.id === subscription.wallet_id &&
          w.currency === subscription.currency,
      );
      setWalletId(
        subscription.wallet_id && validWallet
          ? subscription.wallet_id
          : NO_WALLET_VALUE,
      );
      setCategoryId(subscription.category_id ?? '');
      setNote(subscription.note ?? '');
    } else {
      const firstIdrWallet = wallets.find(
        (w) => !w.is_archived && w.currency === 'IDR',
      );
      const defaultCategoryId = findDefaultSubscriptionCategoryId(categories);

      setName('');
      setCurrency('IDR');
      setAmount(null);
      setBillingCycle('monthly');
      setNextBillingDate(getTodayDateString());
      setWalletId(firstIdrWallet?.id ?? NO_WALLET_VALUE);
      setCategoryId(defaultCategoryId);
      setNote('');
    }

    setErrorMessage(null);
    setIsSubmitting(false);
  }, [isOpen, subscription, wallets, categories]);

  const handleSelectCurrency = (nextCurrency: CurrencyCode) => {
    if (nextCurrency === currency) return;
    setCurrency(nextCurrency);
    setErrorMessage(null);

    const nextMatching = wallets.filter(
      (w) => !w.is_archived && w.currency === nextCurrency,
    );
    setWalletId(nextMatching[0]?.id ?? NO_WALLET_VALUE);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage('Nama layanan langganan wajib diisi.');
      return;
    }

    if (amount === null || !Number.isFinite(amount) || amount <= 0) {
      setErrorMessage('Masukkan nominal langganan yang lebih besar dari 0.');
      return;
    }

    if (!nextBillingDate) {
      setErrorMessage('Tanggal tagih berikutnya wajib dipilih.');
      return;
    }

    const resolvedWalletId =
      walletId === NO_WALLET_VALUE || !walletId ? null : walletId;
    const resolvedCategoryId = categoryId || null;

    setIsSubmitting(true);
    try {
      if (subscription) {
        const input: UpdateSubscriptionInput = {
          name: trimmedName,
          currency,
          amount,
          billing_cycle: billingCycle,
          next_billing_date: nextBillingDate,
          wallet_id: resolvedWalletId,
          category_id: resolvedCategoryId,
          note: note.trim() ? note.trim() : null,
        };
        await onSubmit({ mode: 'edit', id: subscription.id, input });
      } else {
        const input: CreateSubscriptionInput = {
          name: trimmedName,
          currency,
          amount,
          billing_cycle: billingCycle,
          next_billing_date: nextBillingDate,
          wallet_id: resolvedWalletId,
          category_id: resolvedCategoryId,
          reminder_days_before: DEFAULT_SUBSCRIPTION_REMINDER_DAYS,
          status: 'active',
          note: note.trim() ? note.trim() : null,
        };
        await onSubmit({ mode: 'create', input });
      }
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menyimpan langganan.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasActiveWalletForCurrency = matchingWallets.some(
    (w) => !w.is_archived,
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title={isEditing ? 'Edit Langganan' : 'Tambah Langganan Baru'}
      description={
        isEditing
          ? 'Perbarui nominal, siklus tagihan, dompet default, atau tanggal tagih berikutnya.'
          : 'Pantau biaya rutin berkala IDR & USD dan catat pembayarannya dalam 1 klik.'
      }
      size="md"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-expense-soft border border-expense/40 px-3.5 py-2.5 text-xs font-medium text-expense"
          >
            {errorMessage}
          </div>
        )}

        {/* Nama Layanan */}
        <Input
          label="Nama Layanan"
          placeholder="Mis. Spotify Premium, Netflix, ChatGPT Plus"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          required
          autoFocus={!isEditing}
        />

        {/* Mata Uang & Nominal */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
          <div className="sm:col-span-5">
            <span className="block text-sm font-medium text-secondary mb-1.5">
              Mata Uang
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(['IDR', 'USD'] as const).map((code) => {
                const selected = currency === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleSelectCurrency(code)}
                    aria-pressed={selected}
                    className={[
                      'h-11 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer',
                      selected
                        ? 'bg-accent-soft text-accent border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]'
                        : 'bg-surface text-secondary border border-border-subtle hover:bg-surface-elevated hover:text-primary',
                    ].join(' ')}
                  >
                    {code}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-7">
            <CurrencyInput
              label={`Nominal (${currency})`}
              currency={currency}
              value={amount}
              onValueChange={setAmount}
              required
            />
          </div>
        </div>

        {/* Siklus Tagihan & Tanggal Tagih Berikutnya */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
          <CustomSelect
            label="Siklus Tagihan"
            sheetTitle="Pilih Siklus Tagihan"
            value={billingCycle}
            onChange={(val) => setBillingCycle(val as SubscriptionBillingCycle)}
            options={CYCLE_OPTIONS}
            searchable={false}
          />

          <DatePickerField
            label="Tanggal Tagih Berikutnya"
            value={nextBillingDate}
            onChange={setNextBillingDate}
            showShortcuts={false}
          />
        </div>

        {/* Dompet Default (difilter sesuai mata uang terpilih) */}
        <div className="space-y-2">
          <CustomSelect
            label={`Dompet Default (${currency})`}
            sheetTitle={`Pilih Dompet ${currency}`}
            value={walletId}
            onChange={setWalletId}
            options={walletOptions}
            placeholder={`Pilih dompet ${currency}`}
            helperText="Otomatis terisi saat mencatat pembayaran langganan ini."
          />

          {!hasActiveWalletForCurrency && (
            <div className="rounded-xl bg-streak-soft border border-streak/40 p-2.5 flex items-start gap-2 text-xs text-primary">
              <Info
                className="h-4 w-4 text-streak shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                Belum ada dompet aktif bermata uang{' '}
                <span className="font-bold">{currency}</span>. Kamu tetap bisa
                menyimpan jadwal ini dan memilih dompet {currency} nanti saat
                mencatat pembayaran.
              </span>
            </div>
          )}
        </div>

        {/* Kategori Pengeluaran */}
        <CategoryPickerField
          label="Kategori Pengeluaran"
          type="expense"
          categories={categories}
          value={categoryId}
          onChange={setCategoryId}
        />

        {/* Catatan Opsional */}
        <Input
          label="Catatan (Opsional)"
          placeholder="Mis. Paket family, tagihan via kartu debit..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={200}
        />

        <div className="pt-3 border-t border-border-subtle flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            {isEditing ? 'Simpan Perubahan' : 'Simpan Langganan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
