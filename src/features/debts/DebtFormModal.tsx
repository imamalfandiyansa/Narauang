import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowDownLeft, ArrowUpRight, Info } from 'lucide-react';
import {
  Badge,
  Button,
  CurrencyInput,
  CustomSelect,
  DatePickerField,
  Input,
  Modal,
  Switch,
  type CustomSelectOption,
} from '../../components/ui';
import { formatCurrency } from '../../lib/currency';
import { getTodayDateString } from '../../lib/date';
import type {
  CreateDebtInput,
  CurrencyCode,
  Debt,
  DebtType,
  UpdateDebtInput,
  Wallet,
} from '../../types';

export type DebtFormSubmitPayload =
  | { mode: 'create'; input: CreateDebtInput }
  | { mode: 'edit'; id: string; input: UpdateDebtInput };

export interface DebtFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  debt: Debt | null;
  defaultType?: DebtType;
  wallets: Wallet[];
  onSubmit: (payload: DebtFormSubmitPayload) => Promise<void>;
}

const DEBT_TYPE_CHOICES: {
  value: DebtType;
  title: string;
  subtitle: string;
}[] = [
  {
    value: 'receivable',
    title: 'Piutang',
    subtitle: 'Meminjamkan uang',
  },
  {
    value: 'payable',
    title: 'Hutang / PayLater',
    subtitle: 'Pinjaman atau tagihan',
  },
];

export function DebtFormModal({
  isOpen,
  onClose,
  debt,
  defaultType = 'receivable',
  wallets,
  onSubmit,
}: DebtFormModalProps) {
  const isEditing = Boolean(debt);
  const hasExistingPayments = Boolean(debt && debt.paid_amount > 0);

  const [type, setType] = useState<DebtType>(defaultType);
  const [personName, setPersonName] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('IDR');
  const [totalAmount, setTotalAmount] = useState<number | null>(null);
  const [affectWallet, setAffectWallet] = useState<boolean>(
    defaultType === 'receivable',
  );
  const [hasManualWalletToggle, setHasManualWalletToggle] = useState(false);
  const [walletId, setWalletId] = useState<string>('');
  const [debtDate, setDebtDate] = useState<string>(getTodayDateString());
  const [dueDate, setDueDate] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const matchingWallets = useMemo(
    () =>
      wallets.filter(
        (w) =>
          w.currency === currency &&
          (!w.is_archived || w.id === debt?.wallet_id),
      ),
    [wallets, currency, debt?.wallet_id],
  );

  const walletOptions = useMemo<CustomSelectOption[]>(
    () =>
      matchingWallets.map((w) => ({
        value: w.id,
        label: w.name,
        badge: w.currency,
        description: formatCurrency(w.current_balance, w.currency),
        icon: w.icon,
        color: w.color,
      })),
    [matchingWallets],
  );

  useEffect(() => {
    if (!isOpen) return;

    if (debt) {
      setType(debt.type);
      setPersonName(debt.person_name);
      setCurrency(debt.currency);
      setTotalAmount(debt.total_amount);
      setAffectWallet(debt.affect_wallet);
      setHasManualWalletToggle(true);
      setWalletId(debt.wallet_id ?? '');
      setDebtDate(debt.debt_date);
      setDueDate(debt.due_date ?? '');
      setNote(debt.note ?? '');
    } else {
      const initialType = defaultType;
      const defaultAffect = initialType === 'receivable';
      const firstIdrWallet = wallets.find(
        (w) => !w.is_archived && w.currency === 'IDR',
      );
      setType(initialType);
      setPersonName('');
      setCurrency('IDR');
      setTotalAmount(null);
      setAffectWallet(defaultAffect);
      setHasManualWalletToggle(false);
      setWalletId(firstIdrWallet?.id ?? '');
      setDebtDate(getTodayDateString());
      setDueDate('');
      setNote('');
    }

    setErrorMessage(null);
    setIsSubmitting(false);
  }, [isOpen, debt, defaultType, wallets]);

  // Pastikan walletId selalu valid untuk mata uang terpilih saat toggle aktif
  useEffect(() => {
    if (!isOpen || !affectWallet) return;
    const exists = matchingWallets.some((w) => w.id === walletId);
    if (!exists) {
      setWalletId(matchingWallets[0]?.id ?? '');
    }
  }, [isOpen, affectWallet, matchingWallets, walletId]);

  const handleSelectType = (nextType: DebtType) => {
    if (hasExistingPayments) return;
    setType(nextType);
    setErrorMessage(null);

    if (!isEditing && !hasManualWalletToggle) {
      setAffectWallet(nextType === 'receivable');
    }
  };

  const handleSelectCurrency = (nextCurrency: CurrencyCode) => {
    if (hasExistingPayments) return;
    setCurrency(nextCurrency);
    setErrorMessage(null);
  };

  const handleToggleAffectWallet = (checked: boolean) => {
    setAffectWallet(checked);
    setHasManualWalletToggle(true);
    setErrorMessage(null);
    if (checked && !matchingWallets.some((w) => w.id === walletId)) {
      setWalletId(matchingWallets[0]?.id ?? '');
    }
  };

  const affectWalletDescription =
    type === 'receivable'
      ? 'Saldo dompet sumber akan berkurang sekarang dan bertambah kembali saat dibayar.'
      : affectWallet
        ? 'Saldo dompet akan bertambah sekarang saat uang pinjaman masuk, lalu berkurang saat kamu membayar.'
        : 'Cocok untuk PayLater: saldo dompet baru berkurang saat kamu membayar tagihan nanti.';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = personName.trim();
    if (!trimmedName) {
      setErrorMessage('Nama orang atau penyedia PayLater wajib diisi.');
      return;
    }

    if (
      totalAmount === null ||
      !Number.isFinite(totalAmount) ||
      totalAmount <= 0
    ) {
      setErrorMessage('Masukkan nominal yang lebih besar dari 0.');
      return;
    }

    if (debt && totalAmount < debt.paid_amount) {
      setErrorMessage(
        `Nominal tidak boleh lebih kecil dari jumlah yang sudah dibayar (${formatCurrency(debt.paid_amount, currency)}).`,
      );
      return;
    }

    if (affectWallet && !walletId) {
      setErrorMessage(
        `Pilih dompet ${currency} terlebih dahulu, atau matikan opsi memengaruhi saldo dompet.`,
      );
      return;
    }

    if (!debtDate) {
      setErrorMessage('Tanggal kejadian wajib dipilih.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (debt) {
        const input: UpdateDebtInput = {
          person_name: trimmedName,
          total_amount: totalAmount,
          affect_wallet: affectWallet,
          wallet_id: affectWallet ? walletId : null,
          debt_date: debtDate,
          due_date: dueDate || null,
          note: note.trim() ? note.trim() : null,
        };
        if (!hasExistingPayments) {
          input.type = type;
          input.currency = currency;
        }
        await onSubmit({ mode: 'edit', id: debt.id, input });
      } else {
        await onSubmit({
          mode: 'create',
          input: {
            type,
            person_name: trimmedName,
            currency,
            total_amount: totalAmount,
            affect_wallet: affectWallet,
            wallet_id: affectWallet ? walletId : null,
            debt_date: debtDate,
            due_date: dueDate || null,
            note: note.trim() ? note.trim() : null,
          },
        });
      }
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan catatan hutang/piutang.',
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
        isEditing ? 'Edit Hutang / Piutang' : 'Catat Hutang / Piutang Baru'
      }
      description={
        isEditing
          ? 'Perubahan nominal atau dompet otomatis menyesuaikan saldo terkait.'
          : 'Pantau piutang ke teman maupun tagihan Hutang & PayLater tanpa mencampuri grafik analitik.'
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

        {/* Pilihan Tipe: Piutang vs Hutang / PayLater */}
        <div>
          <span className="block text-sm font-medium text-secondary mb-1.5">
            Tipe Catatan
          </span>
          <div className="grid grid-cols-2 gap-2">
            {DEBT_TYPE_CHOICES.map((choice) => {
              const selected = type === choice.value;
              const isReceivable = choice.value === 'receivable';
              return (
                <button
                  key={choice.value}
                  type="button"
                  disabled={hasExistingPayments}
                  onClick={() => handleSelectType(choice.value)}
                  aria-pressed={selected}
                  className={[
                    'p-3 rounded-xl text-left transition-all flex items-start gap-2.5',
                    hasExistingPayments
                      ? 'cursor-not-allowed opacity-70'
                      : 'cursor-pointer',
                    selected
                      ? isReceivable
                        ? 'bg-income-soft text-income border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]'
                        : 'bg-streak-soft text-streak border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]'
                      : 'bg-surface text-secondary border border-border-subtle hover:bg-surface-elevated hover:text-primary',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border',
                      selected
                        ? isReceivable
                          ? 'bg-surface text-income border-income/30'
                          : 'bg-surface text-streak border-streak/30'
                        : 'bg-surface-elevated text-muted border-border-subtle',
                    ].join(' ')}
                  >
                    {isReceivable ? (
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs sm:text-sm font-bold leading-tight text-primary">
                      {choice.title}
                    </span>
                    <span className="block text-[11px] text-secondary mt-0.5 leading-snug">
                      {choice.subtitle}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {hasExistingPayments && (
            <p className="text-[11px] text-muted mt-1">
              Tipe &amp; mata uang terkunci karena sudah memiliki riwayat
              cicilan.
            </p>
          )}
        </div>

        {/* Nama Orang / Penyedia PayLater */}
        <Input
          label={
            type === 'receivable'
              ? 'Nama Peminjam'
              : 'Nama Orang / Penyedia PayLater'
          }
          placeholder={
            type === 'receivable'
              ? 'Mis. Budi Santoso, Rina'
              : 'Mis. SPayLater, GoPayLater, Andi'
          }
          value={personName}
          onChange={(e) => setPersonName(e.target.value)}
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
            {hasExistingPayments ? (
              <div className="h-11 px-3 rounded-xl bg-surface-elevated border border-border-subtle flex items-center justify-between">
                <Badge variant="accent" mono>
                  {currency}
                </Badge>
                <span className="text-[11px] text-muted">Terkunci</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                {(['IDR', 'USD'] as const).map((code) => {
                  const selected = currency === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleSelectCurrency(code)}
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
            )}
          </div>

          <div className="sm:col-span-7">
            <CurrencyInput
              label={`Nominal (${currency})`}
              currency={currency}
              value={totalAmount}
              onValueChange={setTotalAmount}
              required
              helperText={
                debt && debt.paid_amount > 0
                  ? `Sudah dibayar: ${formatCurrency(debt.paid_amount, currency)}`
                  : undefined
              }
            />
          </div>
        </div>

        {/* Toggle Sinkronisasi Saldo Dompet */}
        <div className="rounded-xl bg-surface-elevated/75 border border-border-subtle p-3.5 space-y-3">
          <Switch
            checked={affectWallet}
            onCheckedChange={handleToggleAffectWallet}
            label="Memengaruhi saldo dompet sekarang?"
            description={affectWalletDescription}
          />

          {affectWallet && (
            <div className="pt-2 border-t border-border-subtle">
              {walletOptions.length > 0 ? (
                <CustomSelect
                  label={
                    type === 'receivable'
                      ? `Dompet Sumber (${currency})`
                      : `Dompet Penerima (${currency})`
                  }
                  sheetTitle={`Pilih Dompet ${currency}`}
                  value={walletId}
                  onChange={setWalletId}
                  options={walletOptions}
                  placeholder={`Pilih dompet ${currency}`}
                />
              ) : (
                <div className="rounded-xl bg-streak-soft border border-streak/40 p-2.5 flex items-start gap-2 text-xs text-primary">
                  <Info
                    className="h-4 w-4 text-streak shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Belum ada dompet aktif bermata uang{' '}
                    <span className="font-bold">{currency}</span>. Buat dompet{' '}
                    {currency} terlebih dahulu atau matikan opsi sinkronisasi
                    saldo di atas.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tanggal Kejadian & Jatuh Tempo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <DatePickerField
            label="Tanggal Kejadian"
            value={debtDate}
            onChange={setDebtDate}
            showShortcuts
          />

          <DatePickerField
            label="Jatuh Tempo (Opsional)"
            value={dueDate}
            onChange={setDueDate}
            placeholder="Tanpa jatuh tempo"
            allowClear
            showShortcuts={false}
          />
        </div>

        {/* Catatan Opsional */}
        <Input
          label="Catatan (Opsional)"
          placeholder="Mis. Talangan makan siang, cicilan 30 hari..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={200}
        />

        <div className="pt-3 border-t border-border-subtle flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            disabled={affectWallet && walletOptions.length === 0}
          >
            {isEditing ? 'Simpan Perubahan' : 'Simpan Catatan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
