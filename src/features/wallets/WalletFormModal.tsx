import { useEffect, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import {
  Badge,
  Button,
  CategoryIcon,
  Input,
  Modal,
  Select,
  type SelectOption,
} from '../../components/ui';
import { formatCurrency, getCurrencyPrefix } from '../../lib/currency';
import type {
  CreateWalletDTO,
  CurrencyCode,
  UpdateWalletDTO,
  Wallet,
  WalletType,
} from '../../types';

export type WalletFormSubmitPayload =
  | { mode: 'create'; dto: CreateWalletDTO }
  | { mode: 'edit'; id: string; dto: UpdateWalletDTO };

export interface WalletFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  wallet: Wallet | null;
  onSubmit: (payload: WalletFormSubmitPayload) => Promise<void>;
}

const WALLET_TYPE_OPTIONS: SelectOption[] = [
  { value: 'cash', label: 'Tunai (Cash)' },
  { value: 'bank', label: 'Rekening Bank' },
  { value: 'ewallet', label: 'E-Wallet' },
  { value: 'investment', label: 'Investasi' },
  { value: 'other', label: 'Lainnya' },
];

export const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  cash: 'Tunai',
  bank: 'Rekening Bank',
  ewallet: 'E-Wallet',
  investment: 'Investasi',
  other: 'Lainnya',
};

const WALLET_ICON_OPTIONS = [
  'wallet',
  'banknote',
  'landmark',
  'credit-card',
  'wallet-cards',
  'trending-up',
  'piggy-bank',
  'coins',
  'dollar-sign',
  'smartphone',
  'shield',
  'briefcase',
] as const;

const WALLET_COLOR_PALETTE = [
  '#0E7C52',
  '#10B981',
  '#14B8A6',
  '#0EA5E9',
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#EC4899',
  '#F97316',
  '#EAB308',
  '#EF4444',
  '#64748B',
] as const;

export function WalletFormModal({
  isOpen,
  onClose,
  wallet,
  onSubmit,
}: WalletFormModalProps) {
  const isEditing = Boolean(wallet);

  const [name, setName] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('IDR');
  const [type, setType] = useState<WalletType>('cash');
  const [initialBalanceInput, setInitialBalanceInput] = useState('0');
  const [icon, setIcon] = useState<string>('wallet');
  const [color, setColor] = useState<string>('#0E7C52');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (wallet) {
      setName(wallet.name);
      setCurrency(wallet.currency);
      setType(wallet.type);
      setInitialBalanceInput(String(wallet.initial_balance));
      setIcon(wallet.icon);
      setColor(wallet.color);
    } else {
      setName('');
      setCurrency('IDR');
      setType('bank');
      setInitialBalanceInput('0');
      setIcon('landmark');
      setColor('#0E7C52');
    }
    setErrorMessage(null);
    setIsSubmitting(false);
  }, [isOpen, wallet]);

  const parsedInitialBalance = Number(initialBalanceInput);
  const previewBalance = Number.isFinite(parsedInitialBalance)
    ? parsedInitialBalance
    : 0;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage('Nama dompet wajib diisi.');
      return;
    }

    if (
      initialBalanceInput.trim() === '' ||
      !Number.isFinite(parsedInitialBalance)
    ) {
      setErrorMessage('Saldo awal harus berupa angka yang valid.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (wallet) {
        await onSubmit({
          mode: 'edit',
          id: wallet.id,
          dto: {
            name: trimmedName,
            type,
            icon,
            color,
            initial_balance: parsedInitialBalance,
          },
        });
      } else {
        await onSubmit({
          mode: 'create',
          dto: {
            name: trimmedName,
            currency,
            type,
            icon,
            color,
            initial_balance: parsedInitialBalance,
          },
        });
      }
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menyimpan dompet.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Dompet' : 'Tambah Dompet Baru'}
      description={
        isEditing
          ? 'Perbarui detail, tampilan, atau saldo awal dompet.'
          : 'Buat dompet baru dalam mata uang IDR atau USD.'
      }
      size="md"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {/* Live Preview */}
        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-elevated border border-border-subtle">
          <div className="flex items-center gap-3 min-w-0">
            <CategoryIcon iconName={icon} color={color} size="md" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-primary truncate">
                {name.trim() || 'Nama Dompet'}
              </p>
              <p className="text-xs text-muted">
                {WALLET_TYPE_LABELS[type]}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <Badge variant="neutral" mono>
              {currency}
            </Badge>
            <p className="text-xs font-bold font-numeric text-primary mt-1">
              {formatCurrency(previewBalance, currency)}
            </p>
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

        <Input
          label="Nama Dompet"
          placeholder="Mis. BCA Utama, Cash Harian, Broker USD"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          required
          autoFocus
        />

        {/* Mata Uang (dikunci saat Edit sesuai kontrak TYPES.ts) */}
        <div>
          <span className="block text-sm font-medium text-secondary mb-1.5">
            Mata Uang
          </span>
          {isEditing ? (
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle">
              <div className="flex items-center gap-2">
                <Badge variant="accent" mono>
                  {currency}
                </Badge>
                <span className="text-xs font-medium text-secondary">
                  {currency === 'IDR' ? 'Rupiah Indonesia' : 'Dolar Amerika Serikat'}
                </span>
              </div>
              <span className="text-[11px] font-medium text-muted">
                Terkunci
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {(['IDR', 'USD'] as const).map((code) => {
                const selected = currency === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCurrency(code)}
                    className={[
                      'h-11 px-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer',
                      selected
                        ? 'bg-accent-soft text-accent border-[1.5px] border-border-strong shadow-[var(--shadow-neo)]'
                        : 'bg-surface text-secondary border-[1.5px] border-border-subtle hover:bg-surface-elevated hover:text-primary',
                    ].join(' ')}
                  >
                    <span className="font-mono text-xs">{code}</span>
                    <span>{code === 'IDR' ? 'Rupiah' : 'US Dollar'}</span>
                  </button>
                );
              })}
            </div>
          )}
          {isEditing && (
            <p className="text-xs text-muted mt-1">
              Mata uang tidak dapat diubah setelah dompet dibuat agar riwayat
              transaksi tetap akurat.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Jenis Dompet"
            value={type}
            onChange={(e) => setType(e.target.value as WalletType)}
            options={WALLET_TYPE_OPTIONS}
          />

          <Input
            label="Saldo Awal"
            type="number"
            inputMode="decimal"
            step={currency === 'USD' ? '0.01' : '1'}
            numeric
            leftAddon={getCurrencyPrefix(currency)}
            value={initialBalanceInput}
            onChange={(e) => setInitialBalanceInput(e.target.value)}
            helperText={
              isEditing
                ? 'Selisih saldo awal otomatis menyesuaikan saldo kini.'
                : undefined
            }
          />
        </div>

        {/* Pemilih Warna */}
        <div>
          <span className="block text-sm font-medium text-secondary mb-2">
            Warna Aksen
          </span>
          <div className="flex flex-wrap gap-2">
            {WALLET_COLOR_PALETTE.map((swatch) => {
              const selected = color.toLowerCase() === swatch.toLowerCase();
              return (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setColor(swatch)}
                  aria-label={`Pilih warna ${swatch}`}
                  aria-pressed={selected}
                  className={[
                    'w-8 h-8 rounded-full flex items-center justify-center transition-transform cursor-pointer',
                    selected
                      ? 'border-2 border-border-strong shadow-[var(--shadow-neo)] scale-105'
                      : 'border border-border-subtle hover:scale-105',
                  ].join(' ')}
                  style={{ backgroundColor: swatch }}
                >
                  {selected && (
                    <Check
                      className="h-4 w-4 text-on-danger drop-shadow-sm"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pemilih Ikon */}
        <div>
          <span className="block text-sm font-medium text-secondary mb-2">
            Ikon Dompet
          </span>
          <div className="grid grid-cols-6 gap-2">
            {WALLET_ICON_OPTIONS.map((iconKey) => {
              const selected = icon === iconKey;
              return (
                <button
                  key={iconKey}
                  type="button"
                  onClick={() => setIcon(iconKey)}
                  aria-label={`Pilih ikon ${iconKey}`}
                  aria-pressed={selected}
                  className={[
                    'flex items-center justify-center p-1.5 rounded-xl transition-all cursor-pointer',
                    selected
                      ? 'bg-accent-soft border-[1.5px] border-border-strong shadow-[var(--shadow-neo)]'
                      : 'bg-surface border border-border-subtle hover:bg-surface-elevated',
                  ].join(' ')}
                >
                  <CategoryIcon iconName={iconKey} color={color} size="sm" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-border-subtle flex items-center justify-end gap-2">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
          >
            {isEditing ? 'Simpan Perubahan' : 'Buat Dompet'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
