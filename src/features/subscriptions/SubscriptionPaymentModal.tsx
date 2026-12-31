import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, CalendarArrowUp, Repeat } from 'lucide-react';
import {
  Badge,
  Button,
  CurrencyInput,
  CustomSelect,
  DatePickerField,
  Input,
  Modal,
  type CustomSelectOption,
} from '../../components/ui';
import { formatCurrency, roundMoney } from '../../lib/currency';
import { formatDisplayDate, getTodayDateString } from '../../lib/date';
import {
  advanceBillingDate,
  BILLING_CYCLE_LABELS,
  BILLING_CYCLE_SUFFIXES,
  getSubscriptionPaymentLock,
} from '../../services/subscriptionService';
import type {
  RecordSubscriptionPaymentInput,
  Subscription,
  Wallet,
} from '../../types';

export interface SubscriptionPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscription: Subscription | null;
  wallets: Wallet[];
  onSubmit: (input: RecordSubscriptionPaymentInput) => Promise<void>;
}

export function SubscriptionPaymentModal({
  isOpen,
  onClose,
  subscription,
  wallets,
  onSubmit,
}: SubscriptionPaymentModalProps) {
  const [walletId, setWalletId] = useState<string>('');
  const [amount, setAmount] = useState<number | null>(null);
  const [paymentDate, setPaymentDate] = useState<string>(getTodayDateString());
  const [note, setNote] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const activeMatchingWallets = useMemo(() => {
    if (!subscription) return [];
    return wallets.filter(
      (w) => !w.is_archived && w.currency === subscription.currency,
    );
  }, [wallets, subscription]);

  const defaultWalletStatus = useMemo(() => {
    if (!subscription) {
      return { isAvailable: false, reason: null as string | null };
    }
    if (!subscription.wallet_id) {
      return {
        isAvailable: false,
        reason: `Langganan ini belum memiliki dompet default. Pilih dompet aktif (${subscription.currency}) untuk mencatat pembayaran.`,
      };
    }

    const foundWallet = wallets.find((w) => w.id === subscription.wallet_id);
    if (!foundWallet) {
      return {
        isAvailable: false,
        reason: `Dompet default sebelumnya sudah dihapus. Pilih dompet aktif (${subscription.currency}) lainnya.`,
      };
    }
    if (foundWallet.is_archived) {
      return {
        isAvailable: false,
        reason: `Dompet default "${foundWallet.name}" sedang diarsipkan. Pilih dompet aktif (${subscription.currency}) lainnya.`,
      };
    }
    if (foundWallet.currency !== subscription.currency) {
      return {
        isAvailable: false,
        reason: `Mata uang dompet default tidak sesuai. Pilih dompet aktif (${subscription.currency}).`,
      };
    }

    return { isAvailable: true, reason: null as string | null };
  }, [subscription, wallets]);

  const walletOptions = useMemo<CustomSelectOption[]>(
    () =>
      activeMatchingWallets.map((w) => ({
        value: w.id,
        label: w.name,
        badge: w.currency,
        description: formatCurrency(w.current_balance, w.currency),
        icon: w.icon,
        color: w.color,
      })),
    [activeMatchingWallets],
  );

  useEffect(() => {
    if (!isOpen || !subscription) return;

    const validDefault = wallets.find(
      (w) =>
        w.id === subscription.wallet_id &&
        !w.is_archived &&
        w.currency === subscription.currency,
    );

    setWalletId(validDefault ? validDefault.id : '');
    setAmount(subscription.amount);
    setPaymentDate(getTodayDateString());
    setNote(`Langganan: ${subscription.name}`);
    setErrorMessage(null);
    setIsSubmitting(false);
  }, [isOpen, subscription, wallets]);

  if (!subscription) return null;

  const paymentLock = getSubscriptionPaymentLock(subscription);
  if (!paymentLock.canRecordPayment) return null;

  const selectedWallet =
    activeMatchingWallets.find((w) => w.id === walletId) ?? null;
  const safeAmount =
    amount !== null && Number.isFinite(amount) ? roundMoney(amount) : 0;
  const nextCycleDate = advanceBillingDate(
    subscription.next_billing_date,
    subscription.billing_cycle,
  );
  const amountDiffers =
    amount !== null && roundMoney(amount) !== roundMoney(subscription.amount);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const currentLock = getSubscriptionPaymentLock(subscription);
    if (!currentLock.canRecordPayment) {
      setErrorMessage(
        `Periode saat ini sudah lunas. Pembayaran periode berikutnya baru dibuka pada ${formatDisplayDate(currentLock.unlockDate)}.`,
      );
      return;
    }

    if (!walletId) {
      setErrorMessage(
        `Pilih dompet aktif (${subscription.currency}) terlebih dahulu.`,
      );
      return;
    }

    if (amount === null || !Number.isFinite(amount) || amount <= 0) {
      setErrorMessage('Masukkan nominal pembayaran yang lebih besar dari 0.');
      return;
    }

    if (!paymentDate) {
      setErrorMessage('Tanggal bayar wajib dipilih.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        subscription_id: subscription.id,
        wallet_id: walletId,
        amount: roundMoney(amount),
        payment_date: paymentDate,
        note: note.trim() ? note.trim() : `Langganan: ${subscription.name}`,
      });
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Gagal mencatat pembayaran langganan.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title="Catat Pembayaran Langganan"
      description="Transaksi pengeluaran akan otomatis dicatat, saldo dompet berkurang, dan jadwal tagih maju 1 siklus."
      size="md"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {/* Ringkasan Langganan */}
        <div className="rounded-xl bg-surface-elevated border border-border-subtle p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-subscription-soft text-subscription border border-subscription/30 flex items-center justify-center shrink-0">
                <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="text-sm font-bold text-primary truncate">
                {subscription.name}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Badge variant="subscription">
                {BILLING_CYCLE_LABELS[subscription.billing_cycle]}
              </Badge>
              <Badge
                variant={subscription.currency === 'USD' ? 'transfer' : 'accent'}
                mono
              >
                {subscription.currency}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border-subtle text-xs">
            <div>
              <span className="block text-[11px] text-muted">
                Tarif Langganan
              </span>
              <span className="font-bold font-numeric text-primary">
                {formatCurrency(subscription.amount, subscription.currency)}
                <span className="font-medium text-muted">
                  {BILLING_CYCLE_SUFFIXES[subscription.billing_cycle]}
                </span>
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-muted">
                Jadwal Setelah Bayar
              </span>
              <span className="inline-flex items-center gap-1 font-bold font-numeric text-subscription">
                <CalendarArrowUp className="h-3.5 w-3.5 shrink-0" />
                {formatDisplayDate(nextCycleDate)}
              </span>
            </div>
          </div>
        </div>

        {/* Peringatan jika dompet default dihapus/diarsipkan */}
        {!defaultWalletStatus.isAvailable && defaultWalletStatus.reason && (
          <div
            role="status"
            className="rounded-xl bg-streak-soft border border-streak/40 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-primary"
          >
            <AlertTriangle
              className="h-4 w-4 text-streak shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{defaultWalletStatus.reason}</span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-expense-soft border border-expense/40 px-3.5 py-2.5 text-xs font-medium text-expense"
          >
            {errorMessage}
          </div>
        )}

        {/* Pilihan Dompet Aktif Sesuai Mata Uang */}
        {activeMatchingWallets.length > 0 ? (
          <CustomSelect
            label={`Bayar dari Dompet (${subscription.currency})`}
            sheetTitle={`Pilih Dompet Aktif (${subscription.currency})`}
            value={walletId}
            onChange={(nextVal) => {
              setWalletId(nextVal);
              setErrorMessage(null);
            }}
            options={walletOptions}
            placeholder={`Pilih dompet aktif (${subscription.currency})...`}
            helperText={
              selectedWallet && safeAmount > 0
                ? `Saldo ${selectedWallet.name} akan berkurang -${formatCurrency(safeAmount, subscription.currency)}.`
                : `Hanya menampilkan dompet aktif bermata uang ${subscription.currency}.`
            }
          />
        ) : (
          <div className="rounded-xl bg-expense-soft border border-expense/40 p-3 text-xs text-expense font-medium">
            Tidak ada dompet aktif bermata uang {subscription.currency}. Buat
            atau pulihkan dompet {subscription.currency} di halaman Dompet
            terlebih dahulu.
          </div>
        )}

        {/* Nominal Pembayaran (bisa diedit untuk selisih kurs USD / biaya admin) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-sm font-medium text-secondary">
              Nominal Pembayaran ({subscription.currency})
            </label>
            {amountDiffers && (
              <button
                type="button"
                onClick={() => setAmount(subscription.amount)}
                className="text-[11px] font-semibold text-accent hover:underline cursor-pointer"
              >
                Gunakan tarif standar (
                {formatCurrency(subscription.amount, subscription.currency)})
              </button>
            )}
          </div>

          <CurrencyInput
            aria-label={`Nominal pembayaran (${subscription.currency})`}
            currency={subscription.currency}
            value={amount}
            onValueChange={(nextVal) => {
              setAmount(nextVal);
              setErrorMessage(null);
            }}
            required
            helperText="Dapat disesuaikan jika terdapat selisih kurs USD, pajak, atau biaya admin."
          />
        </div>

        {/* Tanggal Bayar */}
        <DatePickerField
          label="Tanggal Bayar"
          value={paymentDate}
          onChange={setPaymentDate}
          showShortcuts
        />

        {/* Catatan Transaksi */}
        <Input
          label="Catatan Transaksi"
          placeholder={`Langganan: ${subscription.name}`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={160}
        />

        <div className="pt-3 border-t border-border-subtle flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            disabled={
              activeMatchingWallets.length === 0 || !walletId || safeAmount <= 0
            }
          >
            Catat Bayar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
