import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, Check, RotateCcw, Upload, User } from 'lucide-react';
import { Badge, Button, Modal } from '../../components/ui';
import {
  AVATAR_PRESETS,
  compressImageToSquareDataUrl,
} from '../../lib/avatarPresets';
import type { AuthMode } from '../../types';

export interface AvatarPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAvatarUrl: string | null;
  googleAvatarUrl: string | null;
  hasCustomAvatar: boolean;
  displayName: string;
  mode: AuthMode | null;
  onSave: (nextAvatarUrl: string | null) => Promise<void>;
}

export function AvatarPickerModal({
  isOpen,
  onClose,
  currentAvatarUrl,
  googleAvatarUrl,
  hasCustomAvatar,
  displayName,
  mode,
  onSave,
}: AvatarPickerModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [draftAvatar, setDraftAvatar] = useState<string | null>(
    currentAvatarUrl,
  );
  const [useGoogleDefault, setUseGoogleDefault] = useState(false);
  const [uploadMeta, setUploadMeta] = useState<string | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraftAvatar(currentAvatarUrl);
    setUseGoogleDefault(!hasCustomAvatar && mode === 'supabase');
    setUploadMeta(null);
    setErrorMessage(null);
    setIsProcessingFile(false);
    setIsSaving(false);
  }, [isOpen, currentAvatarUrl, hasCustomAvatar, mode]);

  const initials = (displayName || 'N')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset input agar file yang sama tetap bisa dipilih ulang
    event.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    setIsProcessingFile(true);
    try {
      const processed = await compressImageToSquareDataUrl(file);
      const kb = Math.max(1, Math.round(processed.byteSize / 1024));
      setDraftAvatar(processed.dataUrl);
      setUseGoogleDefault(false);
      setUploadMeta(
        `Crop 200×200px · ~${kb} KB (${processed.format.toUpperCase()})`,
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Gagal memproses gambar. Coba foto lain.',
      );
    } finally {
      setIsProcessingFile(false);
    }
  };

  const handleSelectPreset = (dataUrl: string) => {
    setErrorMessage(null);
    setUploadMeta(null);
    setUseGoogleDefault(false);
    setDraftAvatar(dataUrl);
  };

  const handleRestoreGoogle = () => {
    setErrorMessage(null);
    setUploadMeta(null);
    setUseGoogleDefault(true);
    setDraftAvatar(googleAvatarUrl);
  };

  const handleUseInitials = () => {
    setErrorMessage(null);
    setUploadMeta(null);
    setUseGoogleDefault(false);
    setDraftAvatar(null);
  };

  const handleSave = async () => {
    setErrorMessage(null);
    setIsSaving(true);
    try {
      const payload =
        mode === 'supabase' && useGoogleDefault ? null : draftAvatar;
      await onSave(payload);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menyimpan foto profil.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const previewUrl =
    mode === 'supabase' && useGoogleDefault ? googleAvatarUrl : draftAvatar;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isSaving) onClose();
      }}
      title="Ubah Foto Profil"
      description="Unggah fotomu sendiri atau pilih avatar ilustrasi ramah bertema Narauang."
      size="md"
      footer={
        <>
          <Button variant="ghost" disabled={isSaving} onClick={onClose}>
            Batal
          </Button>
          <Button
            variant="primary"
            isLoading={isSaving}
            disabled={isProcessingFile}
            onClick={() => void handleSave()}
          >
            Simpan Foto
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Pratinjau Foto Profil */}
        <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-surface-elevated border border-border-subtle">
          <div className="w-16 h-16 rounded-2xl overflow-hidden border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)] bg-accent text-on-accent flex items-center justify-center shrink-0">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-xl font-extrabold">{initials}</span>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-bold text-primary truncate">
              {displayName}
            </p>
            {uploadMeta ? (
              <Badge variant="accent" className="font-numeric text-[11px]">
                {uploadMeta}
              </Badge>
            ) : mode === 'supabase' && useGoogleDefault ? (
              <p className="text-xs text-muted">
                Menggunakan foto bawaan akun Google.
              </p>
            ) : previewUrl ? (
              <p className="text-xs text-muted">
                Pratinjau foto profil baru siap disimpan.
              </p>
            ) : (
              <p className="text-xs text-muted">
                Menggunakan inisial nama ({initials}).
              </p>
            )}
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

        {/* Opsi 1: Unggah Foto dari Perangkat */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold uppercase tracking-wider text-muted">
            1. Unggah dari Perangkat
          </span>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />

          <button
            type="button"
            disabled={isProcessingFile || isSaving}
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border-[length:var(--card-border-width)] border-dashed border-border-strong/50 hover:border-accent bg-surface hover:bg-accent-soft/40 transition-all cursor-pointer text-left disabled:opacity-60"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-accent-soft text-accent border border-accent/30 flex items-center justify-center shrink-0">
                <Upload className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-primary">
                  {isProcessingFile
                    ? 'Memproses & mengompres foto...'
                    : 'Pilih Foto dari Galeri'}
                </span>
                <span className="block text-xs text-muted mt-0.5">
                  Otomatis di-crop persegi 200×200px &amp; dikompres ringan
                </span>
              </span>
            </span>

            <Camera
              className="h-4 w-4 text-muted shrink-0"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Opsi 2: 8 Avatar Preset Bertema Narauang */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold uppercase tracking-wider text-muted">
            2. Pilih Avatar Preset
          </span>

          <div className="grid grid-cols-4 gap-2.5">
            {AVATAR_PRESETS.map((preset) => {
              const isSelected =
                !useGoogleDefault && draftAvatar === preset.dataUrl;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.dataUrl)}
                  aria-label={`Pilih avatar ${preset.label}`}
                  aria-pressed={isSelected}
                  className={[
                    'relative flex flex-col items-center gap-1.5 p-2 rounded-2xl border transition-all cursor-pointer',
                    isSelected
                      ? 'bg-accent-soft border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]'
                      : 'bg-surface-elevated/70 border-border-subtle hover:border-border-strong hover:bg-surface',
                  ].join(' ')}
                >
                  <img
                    src={preset.dataUrl}
                    alt={preset.label}
                    className="w-12 h-12 rounded-xl object-cover"
                  />
                  <span className="text-[10px] font-semibold text-secondary truncate max-w-full">
                    {preset.label.split(' ')[0]}
                  </span>
                  {isSelected && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-accent text-on-accent border border-border-strong flex items-center justify-center">
                      <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Opsi 3: Kembalikan ke Foto Google (khusus akun Google) atau Inisial (Demo) */}
        <div className="pt-2 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2">
          {mode === 'supabase' ? (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              disabled={useGoogleDefault && !hasCustomAvatar}
              onClick={handleRestoreGoogle}
            >
              Gunakan Foto Google
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<User className="h-3.5 w-3.5" />}
              disabled={!draftAvatar}
              onClick={handleUseInitials}
            >
              Pakai Inisial Nama
            </Button>
          )}

          <span className="text-[11px] text-muted">
            Langsung sinkron di seluruh aplikasi
          </span>
        </div>
      </div>
    </Modal>
  );
}
