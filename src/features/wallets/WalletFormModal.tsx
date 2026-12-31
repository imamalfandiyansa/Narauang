import { useEffect, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import {
  Badge,
  Button,
  CategoryIcon,
  CurrencyInput,
  CustomSelect,
  Input,
  Modal,
  type CustomSelectOption,
} from '../../components/ui';
import { WALLET_PRESETS, type WalletPreset } from '../../lib/walletPresets';
import type {
  CreateWalletDTO,
  CurrencyCode,
  UpdateWalletDTO,
  Wallet,
  WalletType,
} from '../../types';
import { WalletVisualCard } from './WalletVisualCard';

export type WalletFormSubmitPayload =
  | { mode: 'create'; dto: CreateWalletDTO }
  | { mode: 'edit'; id: string; dto: UpdateWalletDTO };

export interface WalletFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  wallet: Wallet | null;
  onSubmit: (payload: WalletFormSubmitPayload) => Promise<void>;
}

const WALLET_TYPE_OPTIONS: CustomSelectOption[] = [
  { value: 'cash', label: 'Tunai (Cash)', icon: 'banknote', color: '#10B981' },
  { value: 'bank', label: 'Rekening Bank', icon: 'landmark', color: '#2563EB' },
  { value: 'ewallet', label: 'E-Wallet', icon: 'smartphone', color: '#0EA5E9' },
  {
    value: 'investment',
    label: 'Investasi',
    icon: 'trending-up',
    color: '#8B5CF6',
  },
  { value: 'other', label: 'Lainnya', icon: 'wallet', color: '#64748B' },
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
  '#00529B',
  '#003D79',
  '#006677',
  '#6D28D9',
  '#4C3494',
  '#00AED6',
  '#118EEA',
  '#D97706',
  '#EA580C',
  '#EE4D2D',
  '#64748B',
] as const;

const PRESET_SUGGESTED_NAMES = new Set(
  WALLET_PRESETS.map((p) => p.suggestedName.toLowerCase()).filter(Boolean),
);

export function WalletFormModal({
  isOpen,
  onClose,
  wallet,
  onSubmit,
}: WalletFormModalProps) {
  const isEditing = Boolean(wallet);

  const [selectedPresetId, setSelectedPresetId] = useState<string>('custom');
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('IDR');
  const [type, setType] = useState<WalletType>('bank');
  const [availableBalance, setAvailableBalance] = useState<number | null>(0);
  const [icon, setIcon] = useState<string>('landmark');
  const [color, setColor] = useState<string>('#0E7C52');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (wallet) {
      const matchedPreset = WALLET_PRESETS.find(
        (p) =>
          !p.isCustom &&
          p.color.toLowerCase() === wallet.color.toLowerCase() &&
          p.type === wallet.type,
      );
      setSelectedPresetId(matchedPreset?.id ?? 'custom');
      setName(wallet.name);
      setCurrency(wallet.currency);
      setType(wallet.type);
      setAvailableBalance(wallet.current_balance);
      setIcon(wallet.icon);
      setColor(wallet.color);
    } else {
      setSelectedPresetId('custom');
      setName('');
      setCurrency('IDR');
      setType('bank');
      setAvailableBalance(0);
      setIcon('landmark');
      setColor('#0E7C52');
    }
    setErrorMessage(null);
    setIsSubmitting(false);
  }, [isOpen, wallet]);

  const handleSelectPreset = (preset: WalletPreset) => {
    setSelectedPresetId(preset.id);
    setColor(preset.color);
    setType(preset.type);
    setIcon(preset.icon);

    // Preset bank / e-wallet lokal Indonesia otomatis menetapkan mata uang ke IDR
    if (!isEditing && preset.defaultCurrency) {
      setCurrency(preset.defaultCurrency);
    }

    if (!preset.isCustom && preset.suggestedName) {
      const currentTrimmed = name.trim();
      const canAutofillName =
        !isEditing &&
        (!currentTrimmed ||
          PRESET_SUGGESTED_NAMES.has(currentTrimmed.toLowerCase()));
      if (canAutofillName) {
        setName(preset.suggestedName);
      }
    }
  };

  const previewBalance =
    availableBalance !== null && Number.isFinite(availableBalance)
      ? availableBalance
      : 0;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage('Nama dompet wajib diisi.');
      return;
    }

    const targetBalance =
      availableBalance !== null && Number.isFinite(availableBalance)
        ? availableBalance
        : 0;

    setIsSubmitting(true);
    try {
      if (wallet) {
        const newInitialBalance =
          targetBalance === wallet.current_balance
            ? wallet.initial_balance
            : Number(
                (
                  wallet.initial_balance +
                  (targetBalance - wallet.current_balance)
                ).toFixed(2),
              );

        await onSubmit({
          mode: 'edit',
          id: wallet.id,
          dto: {
            name: trimmedName,
            type,
            icon,
            color,
            initial_balance: newInitialBalance,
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
            initial_balance: targetBalance,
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
          ? 'Perbarui detail, gaya kartu, atau saldo dompet.'
          : 'Pilih preset cepat bank/e-wallet atau atur warna sesuai gayamu.'
      }
      size="md"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {/* Live Preview Kartu Dompet Penuh Warna */}
        <WalletVisualCard
          size="compact"
          wallet={{
            name: name.trim() || 'Nama Dompet',
            currency,
            type,
            icon,
            color,
            current_balance: previewBalance,
          }}
        />

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-expense-soft border border-expense/40 px-3.5 py-2.5 text-xs font-medium text-expense"
          >
            {errorMessage}
          </div>
        )}

        {/* Preset Cepat Bank & E-Wallet Populer Indonesia */}
        <div>
          <span className="block text-sm font-medium text-secondary mb-2">
            Preset Cepat
          </span>
          <div className="flex flex-wrap gap-1.5">
            {WALLET_PRESETS.map((preset) => {
              const active = selectedPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  aria-pressed={active}
                  className={[
                    'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer',
                    active
                      ? 'bg-accent-soft text-accent border-[1.5px] border-border-strong shadow-[var(--shadow-neo)]'
                      : 'bg-surface-elevated text-secondary border border-border-subtle hover:border-border-strong hover:text-primary',
                  ].join(' ')}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-border-strong/30"
                    style={{ backgroundColor: preset.color }}
                    aria-hidden="true"
                  />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <Input
          label="Nama Dompet"
          placeholder="Mis. BCA Utama, Krom Bank, GoPay, Broker USD"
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
                  {currency === 'IDR'
                    ? 'Rupiah Indonesia'
                    : 'Dolar Amerika Serikat'}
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
          <CustomSelect
            label="Jenis Dompet"
            sheetTitle="Pilih Jenis Dompet"
            value={type}
            onChange={(nextVal) => setType(nextVal as WalletType)}
            options={WALLET_TYPE_OPTIONS}
            searchable={false}
          />

          <CurrencyInput
            label="Saldo Tersedia"
            currency={currency}
            value={availableBalance}
            onValueChange={setAvailableBalance}
            allowNegative
            helperText={
              isEditing
                ? 'Menyesuaikan saldo langsung tanpa menambah riwayat transaksi.'
                : undefined
            }
          />
        </div>

        {/* Pemilih Warna */}
        <div>
          <span className="block text-sm font-medium text-secondary mb-2">
            Warna Kartu
          </span>
          <div className="flex flex-wrap gap-2">
            {WALLET_COLOR_PALETTE.map((swatch) => {
              const selected = color.toLowerCase() === swatch.toLowerCase();
              return (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => {
                    setColor(swatch);
                    setSelectedPresetId('custom');
                  }}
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
              const selected = icon.trim().toLowerCase() === iconKey;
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
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            {isEditing ? 'Simpan Perubahan' : 'Buat Dompet'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
