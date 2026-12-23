import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  Pencil,
  Plus,
  Trash2,
  Wallet as WalletIcon,
} from 'lucide-react';
import { useToast } from '../../app/ToastProvider';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  CategoryIcon,
  Modal,
  Switch,
} from '../../components/ui';
import { formatCurrency, formatIDR, formatUSD } from '../../lib/currency';
import { emitDataChanged, subscribeDataChanged } from '../../lib/dataEvents';
import { useRepository } from '../../repositories/RepositoryContext';
import { evaluateAndSyncGamification } from '../../services/gamificationService';
import type { Wallet } from '../../types';
import {
  WALLET_TYPE_LABELS,
  WalletFormModal,
  type WalletFormSubmitPayload,
} from './WalletFormModal';

export function WalletsPage() {
  const repository = useRepository();
  const { showToast, showBadgeToast } = useToast();

  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [showArchived, setShowArchived] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [pendingActionWallet, setPendingActionWallet] = useState<Wallet | null>(
    null,
  );
  const [isActionLoading, setIsActionLoading] = useState(false);

  const loadWallets = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await repository.wallets.getAll(true);
      setWallets(data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal memuat daftar dompet.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [repository]);

  useEffect(() => {
    void loadWallets();
  }, [loadWallets]);

  useEffect(() => {
    return subscribeDataChanged((domain) => {
      if (domain === 'transactions' || domain === 'wallets' || domain === 'all') {
        void loadWallets();
      }
    });
  }, [loadWallets]);

  const activeWallets = useMemo(
    () => wallets.filter((w) => !w.is_archived),
    [wallets],
  );

  const archivedWallets = useMemo(
    () => wallets.filter((w) => w.is_archived),
    [wallets],
  );

  const totals = useMemo(() => {
    let idr = 0;
    let idrCount = 0;
    let usd = 0;
    let usdCount = 0;

    for (const wallet of activeWallets) {
      if (wallet.currency === 'IDR') {
        idr += wallet.current_balance;
        idrCount += 1;
      } else {
        usd += wallet.current_balance;
        usdCount += 1;
      }
    }

    return { idr, idrCount, usd, usdCount };
  }, [activeWallets]);

  const handleOpenCreate = () => {
    setEditingWallet(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (wallet: Wallet) => {
    setEditingWallet(wallet);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (payload: WalletFormSubmitPayload) => {
    setStatusMessage(null);
    if (payload.mode === 'create') {
      await repository.wallets.create(payload.dto);
      showToast({
        title: 'Dompet ditambahkan',
        description: `"${payload.dto.name}" (${payload.dto.currency}) siap digunakan.`,
        variant: 'success',
      });
      try {
        const gamiResult = await evaluateAndSyncGamification(repository);
        for (const badge of gamiResult.newlyUnlockedBadges) {
          showBadgeToast(badge.name, badge.xp_reward);
        }
        emitDataChanged('gamification');
      } catch {
        // Jangan gagalkan pembuatan dompet jika evaluasi badge terkendala
      }
    } else {
      await repository.wallets.update(payload.id, payload.dto);
      showToast({
        title: 'Dompet diperbarui',
        description: 'Perubahan dompet berhasil disimpan.',
        variant: 'success',
      });
    }
    emitDataChanged('wallets');
    await loadWallets();
  };

  const handleToggleArchive = async (wallet: Wallet, archive: boolean) => {
    setIsActionLoading(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await repository.wallets.update(wallet.id, { is_archived: archive });
      setPendingActionWallet(null);
      showToast({
        title: archive ? 'Dompet diarsipkan' : 'Dompet dipulihkan',
        description: archive
          ? `"${wallet.name}" disembunyikan, riwayat transaksinya tetap aman.`
          : `"${wallet.name}" kembali muncul di daftar dompet aktif.`,
        variant: 'info',
      });
      emitDataChanged('wallets');
      await loadWallets();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Gagal memperbarui status arsip dompet.',
      );
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleConfirmPermanentDelete = async () => {
    if (!pendingActionWallet) return;
    setIsActionLoading(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const targetName = pendingActionWallet.name;
      await repository.wallets.delete(pendingActionWallet.id);
      setPendingActionWallet(null);
      showToast({
        title: 'Dompet dihapus permanen',
        description: `"${targetName}" beserta transaksinya telah dihapus.`,
        variant: 'info',
      });
      emitDataChanged('wallets');
      await loadWallets();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menghapus dompet.',
      );
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Halaman */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
            Dompet
          </h1>
          <p className="text-xs sm:text-sm text-secondary mt-0.5">
            Kelola dompet IDR &amp; USD, pantau saldo terkini, dan arsipkan
            dompet yang sudah tidak dipakai.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={handleOpenCreate}
        >
          Tambah Dompet
        </Button>
      </div>

      {/* Ringkasan Saldo Dual-Currency */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-32 rounded-2xl bg-surface-elevated animate-pulse" />
          <div className="h-32 rounded-2xl bg-surface-elevated animate-pulse" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card variant="accent">
            <CardHeader className="mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider opacity-85">
                Total Dompet IDR Aktif
              </span>
              <Badge
                variant="neutral"
                mono
                className="bg-surface/90 text-primary border-border-strong"
              >
                IDR
              </Badge>
            </CardHeader>
            <p className="text-2xl sm:text-3xl font-bold font-numeric tracking-tight">
              {formatIDR(totals.idr)}
            </p>
            <p className="text-xs font-medium opacity-80 mt-2 font-numeric">
              {totals.idrCount} dompet Rupiah aktif
            </p>
          </Card>

          <Card variant="default">
            <CardHeader className="mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Total Dompet USD Aktif
              </span>
              <Badge variant="transfer" mono>
                USD
              </Badge>
            </CardHeader>
            <p className="text-2xl sm:text-3xl font-bold font-numeric tracking-tight text-primary">
              {formatUSD(totals.usd)}
            </p>
            <p className="text-xs font-medium text-muted mt-2 font-numeric">
              {totals.usdCount} dompet US Dollar aktif
            </p>
          </Card>
        </div>
      )}

      {/* Notifikasi Status / Error */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl bg-expense-soft border border-expense/40 px-4 py-3 text-xs sm:text-sm font-medium text-expense flex items-center justify-between gap-3"
        >
          <span>{errorMessage}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void loadWallets()}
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

      {/* Bar Kontrol & Toggle Arsip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold text-primary">Dompet Aktif</h2>
          <Badge variant="neutral" className="font-numeric">
            {activeWallets.length}
          </Badge>
        </div>

        <div className="flex items-center gap-2.5">
          <Switch
            checked={showArchived}
            onCheckedChange={setShowArchived}
            label={`Tampilkan arsip (${archivedWallets.length})`}
          />
        </div>
      </div>

      {/* Daftar Dompet Aktif */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-44 rounded-2xl bg-surface-elevated animate-pulse"
            />
          ))}
        </div>
      ) : activeWallets.length === 0 ? (
        <Card variant="subtle" className="py-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-surface-elevated border border-border-subtle flex items-center justify-center text-muted mx-auto mb-3">
            <WalletIcon className="h-7 w-7" aria-hidden="true" />
          </div>
          <h3 className="text-base font-bold text-primary">
            Belum ada dompet aktif
          </h3>
          <p className="text-sm text-secondary mt-1 max-w-sm mx-auto">
            Tambahkan dompet IDR atau USD pertamamu untuk mulai melacak saldo
            keuangan harian.
          </p>
          <div className="mt-4">
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={handleOpenCreate}
            >
              Tambah Dompet
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeWallets.map((wallet) => (
            <Card
              key={wallet.id}
              variant="default"
              className="flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <CategoryIcon
                      iconName={wallet.icon}
                      color={wallet.color}
                      size="md"
                    />
                    <div className="min-w-0">
                      <CardTitle className="truncate">{wallet.name}</CardTitle>
                      <CardDescription>
                        {WALLET_TYPE_LABELS[wallet.type]}
                      </CardDescription>
                    </div>
                  </div>
                  <Badge
                    variant={wallet.currency === 'USD' ? 'transfer' : 'neutral'}
                    mono
                  >
                    {wallet.currency}
                  </Badge>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-medium text-muted">Saldo Kini</p>
                  <p
                    className={[
                      'text-xl font-bold font-numeric tracking-tight mt-0.5',
                      wallet.current_balance < 0
                        ? 'text-expense'
                        : 'text-primary',
                    ].join(' ')}
                  >
                    {formatCurrency(wallet.current_balance, wallet.currency)}
                  </p>
                  <p className="text-xs text-muted font-numeric mt-1">
                    Saldo awal:{' '}
                    {formatCurrency(wallet.initial_balance, wallet.currency)}
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => handleOpenEdit(wallet)}
                >
                  Edit
                </Button>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={<Archive className="h-3.5 w-3.5" />}
                    disabled={isActionLoading}
                    onClick={() => void handleToggleArchive(wallet, true)}
                    title="Arsipkan dompet tanpa menghapus riwayat transaksi"
                  >
                    Arsipkan
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={isActionLoading}
                    onClick={() => setPendingActionWallet(wallet)}
                    aria-label={`Hapus dompet ${wallet.name}`}
                    title="Hapus permanen"
                    className="text-expense hover:bg-expense-soft hover:text-expense"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Bagian Dompet Diarsipkan */}
      {showArchived && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-primary">
              Dompet Diarsipkan
            </h2>
            <Badge variant="neutral" className="font-numeric">
              {archivedWallets.length}
            </Badge>
          </div>

          {archivedWallets.length === 0 ? (
            <Card variant="subtle" padding="sm">
              <p className="text-xs sm:text-sm text-muted">
                Tidak ada dompet yang diarsipkan. Mengarsipkan dompet berguna
                untuk menyembunyikan dompet lama sambil tetap menjaga riwayat
                transaksinya.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {archivedWallets.map((wallet) => (
                <Card
                  key={wallet.id}
                  variant="subtle"
                  className="flex flex-col justify-between opacity-90"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <CategoryIcon
                          iconName={wallet.icon}
                          color={wallet.color}
                          size="md"
                        />
                        <div className="min-w-0">
                          <CardTitle className="truncate">
                            {wallet.name}
                          </CardTitle>
                          <CardDescription>
                            {WALLET_TYPE_LABELS[wallet.type]}
                          </CardDescription>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <Badge variant="neutral" mono>
                          {wallet.currency}
                        </Badge>
                        <Badge variant="streak" className="text-[10px]">
                          Diarsipkan
                        </Badge>
                      </div>
                    </div>

                    <div className="mt-4">
                      <p className="text-xs font-medium text-muted">
                        Saldo Terakhir
                      </p>
                      <p className="text-lg font-bold font-numeric text-secondary mt-0.5">
                        {formatCurrency(
                          wallet.current_balance,
                          wallet.currency,
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<ArchiveRestore className="h-3.5 w-3.5" />}
                      disabled={isActionLoading}
                      onClick={() => void handleToggleArchive(wallet, false)}
                    >
                      Pulihkan
                    </Button>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenEdit(wallet)}
                        aria-label={`Edit dompet ${wallet.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setPendingActionWallet(wallet)}
                        aria-label={`Hapus permanen dompet ${wallet.name}`}
                        className="text-expense hover:bg-expense-soft hover:text-expense"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Modal Tambah / Edit Dompet */}
      <WalletFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        wallet={editingWallet}
        onSubmit={handleFormSubmit}
      />

      {/* Modal Konfirmasi Arsipkan (Opsi Aman) vs Hapus Permanen */}
      <Modal
        isOpen={Boolean(pendingActionWallet)}
        onClose={() => {
          if (!isActionLoading) setPendingActionWallet(null);
        }}
        title={
          pendingActionWallet?.is_archived
            ? 'Hapus Permanen Dompet?'
            : 'Arsipkan atau Hapus Dompet?'
        }
        description={
          pendingActionWallet
            ? `${pendingActionWallet.name} (${pendingActionWallet.currency})`
            : undefined
        }
        size="sm"
      >
        {pendingActionWallet && (
          <div className="space-y-4">
            <div className="rounded-xl bg-expense-soft border border-expense/40 p-3.5 flex items-start gap-2.5">
              <AlertTriangle
                className="h-4 w-4 text-expense shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="text-xs leading-relaxed text-primary">
                <p className="font-bold text-expense">
                  Perhatian: Hapus Permanen Menghapus Riwayat Transaksi
                </p>
                <p className="mt-1 text-secondary">
                  Menghapus dompet secara permanen akan ikut menghapus seluruh
                  transaksi yang terhubung ke dompet ini dan tidak dapat
                  dibatalkan.
                </p>
              </div>
            </div>

            {!pendingActionWallet.is_archived && (
              <div className="rounded-xl bg-accent-soft border border-accent/35 p-3.5 text-xs leading-relaxed text-primary">
                <p className="font-bold text-accent">
                  Opsi Aman: Arsipkan Dompet
                </p>
                <p className="mt-1 text-secondary">
                  Dompet akan disembunyikan dari daftar aktif dan form baru,
                  namun seluruh riwayat transaksi &amp; analitik historis tetap
                  tersimpan utuh.
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-2">
              {!pendingActionWallet.is_archived && (
                <Button
                  variant="primary"
                  size="md"
                  fullWidth
                  isLoading={isActionLoading}
                  leftIcon={<Archive className="h-4 w-4" />}
                  onClick={() =>
                    void handleToggleArchive(pendingActionWallet, true)
                  }
                >
                  Arsipkan Dompet (Disarankan)
                </Button>
              )}

              <Button
                variant="danger"
                size="md"
                fullWidth
                isLoading={isActionLoading}
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={() => void handleConfirmPermanentDelete()}
              >
                Hapus Permanen Beserta Transaksi
              </Button>

              <Button
                variant="ghost"
                size="sm"
                fullWidth
                disabled={isActionLoading}
                onClick={() => setPendingActionWallet(null)}
              >
                Batal
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
