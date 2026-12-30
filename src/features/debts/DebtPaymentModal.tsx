import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Ban, CheckCircle2 } from 'lucide-react';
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
import { getTodayDateString } from '../../lib/date';
import { getDebtRemaining } from '../../services/debtService';
import type { CreateDebtPaymentInput, Debt, Wallet } from '../../types';

const NO_WALLET_VALUE = '__NO_WALLET__';

export interface DebtPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  debt: Debt | null;
  wallets: Wallet[];
  onSubmit: (input: CreateDebtPaymentInput) => Promise<void>;
}

export function DebtPaymentModal({
  isOpen,
  onClose,
  debt,
  wallets,
  onSubmit,
}: DebtPaymentModalProps) {
  const [amount, setAmount] = useState<number | null>(null);
  const [selectedWalletValue, setSelectedWalletValue] =
    useState<string>(NO_WALLET_VALUE);
  const [paymentDate, setPaymentDate] = useState<string>(getTodayDateString());
  const [note, setNote] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const remaining = useMemo(
    () => (debt ? getDebtRemaining(debt) : 0),
    [debt],
  );

  const matchingWallets = useMemo(() => {
    if (!debt) return [];
    return wallets.filter(
      (w) => !w.is_archived && w.currency === debt.currency,
    );
  }, [wallets, debt]);

  const walletOptions = useMemo<CustomSelectOption[]>(() => {
    const baseOptions: CustomSelectOption[] = matchingWallets.map((w) => ({
      value: w.id,
      label: w.name,
      badge: w.currency,
      description: formatCurrency(w.current_balance, w.currency),
      icon: w.icon,
      color: w.color,
    }));

    baseOptions.push({
      value: NO_WALLET_VALUE,
      label: 'Tanpa ubah saldo dompet',
      description: 'Hanya mencatat pelunasan tanpa mengubah saldo dompet',
      customIcon: (
        <span className="w-7 h-7 rounded-lg bg-surface-elevated border border-border-subtle text-muted flex items-center justify-center">
          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      ),
    });

    return baseOptions;
  }, [matchingWallets]);

  useEffect(() => {
    if (!isOpen || !debt) return;

    const rem = getDebtRemaining(debt);
    setAmount(rem);
    setPaymentDate(getTodayDateString());
    setNote('');
    setErrorMessage(null);
    setIsSubmitting(false);

    const activeMatching = wallets.filter(
      (w) => !w.is_archived && w.currency === debt.currency,
    );
    const preferredWallet =
      activeMatching.find((w) => w.id === debt.wallet_id) ??
      activeMatching[0] ??
      null;

    setSelectedWalletValue(preferredWallet ? preferredWallet.id : NO_WALLET_VALUE);
  }, [isOpen, debt, wallets]);

  const selectedWallet = useMemo(
    () =>
      selectedWalletValue === NO_WALLET_VALUE
        ? null
        : (matchingWallets.find((w) => w.id === selectedWalletValue) ?? null),
    [matchingWallets, selectedWalletValue],
  );

  if (!debt) return null;

  const safeAmount =
    amount !== null && Number.isFinite(amount) ? roundMoney(amount) : 0;
  const remainingAfter = roundMoney(Math.max(0, remaining - safeAmount));
  const willBeFullPaid = safeAmount > 0 && safeAmount >= remaining;
  const isOverLimit = safeAmount > remaining;

  const walletEffectHint = selectedWallet
    ? debt.type === 'receivable'
      ? `Saldo ${selectedWallet.name} akan bertambah +${formatCurrency(safeAmount, debt.currency)}.`
      : `Saldo ${selectedWallet.name} akan berkurang -${formatCurrency(safeAmount, debt.currency)}.`
    : 'Saldo dompet tidak akan berubah.';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (amount === null || !Number.isFinite(amount) || amount <= 0) {
      setErrorMessage('Masukkan nominal pembayaran yang lebih besar dari 0.');
      return;
    }

    const roundedAmount = roundMoney(amount);
    if (roundedAmount > remaining) {
      setErrorMessage(
        `Nominal tidak boleh melebihi sisa (${formatCurrency(remaining, debt.currency)}).`,
      );
      return;
    }

    if (!paymentDate) {
      setErrorMessage('Tanggal bayar wajib dipilih.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        debt_id: debt.id,
        debt_type: debt.type,
        wallet_id:
          selectedWalletValue === NO_WALLET_VALUE ? null : selectedWalletValue,
        amount: roundedAmount,
        payment_date: paymentDate,
        note: note.trim() ? note.trim() : null,
      });
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal mencatat pembayaran.',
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
      title={
        debt.type === 'receivable'
          ? 'Catat Penerimaan Cicilan / Pelunasan'
          : 'Catat Pembayaran Hutang / PayLater'
      }
      description="Nominal otomatis terisi sisa penuh agar bisa langsung lunas dalam 1 klik, atau kecilkan untuk cicilan."
      size="md"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {/* Ringkasan Sisa */}
        <div className="rounded-xl bg-surface-elevated border border-border-subtle p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-primary truncate">
              {debt.person_name}
            </span>
            <Badge variant={debt.type === 'receivable' ? 'income' : 'streak'}>
              {debt.type === 'receivable' ? 'Piutang' : 'Hutang & PayLater'}
            </Badge>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-border-subtle text-xs">
            <div>
              <span className="block text-[11px] text-muted">Total</span>
              <span className="font-semibold font-numeric text-primary">
                {formatCurrency(debt.total_amount, debt.currency)}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-muted">Terbayar</span>
              <span className="font-semibold font-numeric text-secondary">
                {formatCurrency(debt.paid_amount, debt.currency)}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-muted">Sisa</span>
              <span
                className={[
                  'font-bold font-numeric',
                  debt.type === 'receivable' ? 'text-income' : 'text-expense',
                ].join(' ')}
              >
                {formatCurrency(remaining, debt.currency)}
              </span>
            </div>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-expense-soft border border-expense/40 px-3.5 py-2.5 text-xs font-medium text-expense"
          >
            {errorMessage}
          </div>
        )}

        {/* Input Nominal */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-sm font-medium text-secondary">
              Nominal Pembayaran ({debt.currency})
            </label>
            {safeAmount !== remaining && (
              <button
                type="button"
                onClick={() => {
                  setAmount(remaining);
                  setErrorMessage(null);
                }}
                className="text-[11px] font-semibold text-accent hover:underline cursor-pointer"
              >
                Isi sisa penuh ({formatCurrency(remaining, debt.currency)})
              </button>
            )}
          </div>

          <CurrencyInput
            aria-label={`Nominal pembayaran (${debt.currency})`}
            currency={debt.currency}
            value={amount}
            onValueChange={(nextVal) => {
              setAmount(nextVal);
              setErrorMessage(null);
            }}
            required
            error={
              isOverLimit
                ? `Melebihi sisa ${formatCurrency(remaining, debt.currency)}`
                : undefined
            }
          />

          {!isOverLimit && safeAmount > 0 && (
            <div className="flex items-center gap-1.5 text-xs font-medium">
              {willBeFullPaid ? (
                <span className="inline-flex items-center gap-1 text-income font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Pembayaran ini langsung melunasi catatan.
                </span>
              ) : (
                <span className="text-secondary font-numeric">
                  Dicicil · Sisa setelah bayar:{' '}
                  <span className="font-semibold text-primary">
                    {formatCurrency(remainingAfter, debt.currency)}
                  </span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Pilihan Dompet */}
        <CustomSelect
          label={
            debt.type === 'receivable'
              ? `Masuk ke Dompet (${debt.currency})`
              : `Bayar dari Dompet (${debt.currency})`
          }
          sheetTitle="Pilih Dompet Pembayaran"
          value={selectedWalletValue}
          onChange={setSelectedWalletValue}
          options={walletOptions}
          searchable={walletOptions.length >= 7}
          helperText={walletEffectHint}
        />

        {/* Tanggal Bayar */}
        <DatePickerField
          label="Tanggal Bayar"
          value={paymentDate}
          onChange={setPaymentDate}
          showShortcuts
        />

        {/* Catatan Opsional */}
        <Input
          label="Catatan (Opsional)"
          placeholder="Mis. Transfer BCA, cicilan ke-2..."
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
            disabled={isOverLimit || safeAmount <= 0}
          >
            {willBeFullPaid ? 'Lunasi Sekarang' : 'Catat Cicilan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
