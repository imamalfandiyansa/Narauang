import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  HandCoins,
  LayoutList,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useToast } from '../../app/ToastProvider';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Modal,
  SPRING_SNAPPY,
  StaggerItem,
} from '../../components/ui';
import { formatCurrency, formatIDR, formatUSD, roundMoney } from '../../lib/currency';
import { subscribeDataChanged } from '../../lib/dataEvents';
import { formatDisplayDate, getTodayDateString } from '../../lib/date';
import { getPageCache, setPageCache } from '../../lib/pageCache';
import { useRepository } from '../../repositories/RepositoryContext';
import {
  calculateDeleteDebtWalletImpacts,
  getDebtRemaining,
  getDueDateUrgency,
  groupDebtsByPerson,
} from '../../services/debtService';
import type {
  CreateDebtPaymentInput,
  Debt,
  DebtPayment,
  Wallet,
} from '../../types';
import { useAuth } from '../auth/AuthContext';
import { DebtCard } from './DebtCard';
import { DebtFormModal, type DebtFormSubmitPayload } from './DebtFormModal';
import { DebtPaymentModal } from './DebtPaymentModal';

type DebtFilterTab = 'receivable' | 'payable' | 'paid';
type DebtViewMode = 'records' | 'person';

interface DebtsCachePayload {
  debts: Debt[];
  payments: DebtPayment[];
}

export interface DebtsSectionProps {
  wallets: Wallet[];
}

export function DebtsSection({ wallets }: DebtsSectionProps) {
  const repository = useRepository();
  const { user } = useAuth();
  const { showToast } = useToast();

  const cacheScope = `${repository.mode}:${user?.id ?? 'anon'}`;
  const initialCached = getPageCache<DebtsCachePayload>(cacheScope, 'debts');

  const [debts, setDebts] = useState<Debt[]>(() => initialCached?.debts ?? []);
  const [payments, setPayments] = useState<DebtPayment[]>(
    () => initialCached?.payments ?? [],
  );
  const [isLoading, setIsLoading] = useState(!initialCached);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [filterTab, setFilterTab] = useState<DebtFilterTab>('receivable');
  const [viewMode, setViewMode] = useState<DebtViewMode>('records');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [payingDebt, setPayingDebt] = useState<Debt | null>(null);
  const [deletingDebt, setDeletingDebt] = useState<Debt | null>(null);
  const [deletingPaymentTarget, setDeletingPaymentTarget] = useState<{
    payment: DebtPayment;
    debt: Debt;
  } | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const hasLoadedOnceRef = useRef(Boolean(initialCached));

  const loadDebts = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!options?.silent && !hasLoadedOnceRef.current) {
        setIsLoading(true);
      }
      setErrorMessage(null);
      try {
        const [debtList, paymentList] = await Promise.all([
          repository.debts.listDebts(),
          repository.debts.listPayments(),
        ]);
        setDebts(debtList);
        setPayments(paymentList);
        hasLoadedOnceRef.current = true;
        setPageCache<DebtsCachePayload>(cacheScope, 'debts', {
          debts: debtList,
          payments: paymentList,
        });
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Gagal memuat data Hutang & Piutang.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [repository, cacheScope],
  );

  useEffect(() => {
    void loadDebts({ silent: hasLoadedOnceRef.current });
  }, [loadDebts]);

  useEffect(() => {
    return subscribeDataChanged((domain) => {
      if (domain === 'debts' || domain === 'all') {
        void loadDebts({ silent: true });
      }
    });
  }, [loadDebts]);

  const walletMap = useMemo(
    () => new Map(wallets.map((w) => [w.id, w])),
    [wallets],
  );

  const paymentsByDebtId = useMemo(() => {
    const map = new Map<string, DebtPayment[]>();
    for (const payment of payments) {
      const list = map.get(payment.debt_id);
      if (list) {
        list.push(payment);
      } else {
        map.set(payment.debt_id, [payment]);
      }
    }
    return map;
  }, [payments]);

  // KPI Ringkasan: Total Piutang Aktif & Total Hutang / PayLater Aktif (IDR & USD terpisah)
  const kpi = useMemo(() => {
    const today = getTodayDateString();
    let recIdr = 0;
    let recUsd = 0;
    let recCount = 0;
    const recPeople = new Set<string>();

    let payIdr = 0;
    let payUsd = 0;
    let payCount = 0;
    let payOverdueCount = 0;
    const payPeople = new Set<string>();

    let paidCount = 0;

    for (const debt of debts) {
      if (debt.status === 'paid') {
        paidCount += 1;
        continue;
      }

      const rem = getDebtRemaining(debt);
      const personKey = debt.person_name.trim().toLowerCase();

      if (debt.type === 'receivable') {
        recCount += 1;
        recPeople.add(personKey);
        if (debt.currency === 'USD') {
          recUsd = roundMoney(recUsd + rem);
        } else {
          recIdr = roundMoney(recIdr + rem);
        }
      } else {
        payCount += 1;
        payPeople.add(personKey);
        if (debt.due_date && debt.due_date <= today) {
          payOverdueCount += 1;
        }
        if (debt.currency === 'USD') {
          payUsd = roundMoney(payUsd + rem);
        } else {
          payIdr = roundMoney(payIdr + rem);
        }
      }
    }

    return {
      recIdr,
      recUsd,
      recCount,
      recPeopleCount: recPeople.size,
      payIdr,
      payUsd,
      payCount,
      payOverdueCount,
      payPeopleCount: payPeople.size,
      paidCount,
    };
  }, [debts]);

  const filteredDebts = useMemo(() => {
    if (filterTab === 'paid') {
      return debts.filter((d) => d.status === 'paid');
    }
    return debts.filter((d) => d.type === filterTab && d.status !== 'paid');
  }, [debts, filterTab]);

  const personGroups = useMemo(
    () => groupDebtsByPerson(filteredDebts),
    [filteredDebts],
  );

  const handleOpenCreate = () => {
    setEditingDebt(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (debt: Debt) => {
    setEditingDebt(debt);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (payload: DebtFormSubmitPayload) => {
    if (payload.mode === 'create') {
      await repository.debts.createDebt(payload.input);
      showToast({
        title:
          payload.input.type === 'receivable'
            ? 'Piutang dicatat'
            : 'Hutang / PayLater dicatat',
        description: payload.input.affect_wallet
          ? 'Catatan tersimpan dan saldo dompet otomatis disesuaikan.'
          : 'Catatan tersimpan tanpa mengubah saldo dompet saat ini.',
        variant: 'success',
      });
    } else {
      await repository.debts.updateDebt(payload.id, payload.input);
      showToast({
        title: 'Catatan diperbarui',
        description: 'Perubahan tersimpan dan saldo dompet tetap tersinkronisasi.',
        variant: 'success',
      });
    }
    await loadDebts({ silent: true });
  };

  const handleAddPayment = async (input: CreateDebtPaymentInput) => {
    const targetDebt = payingDebt;
    await repository.debts.addPayment(input);

    const remainingBefore = targetDebt ? getDebtRemaining(targetDebt) : 0;
    const isNowPaid = input.amount >= remainingBefore;

    showToast({
      title: isNowPaid ? 'Catatan lunas!' : 'Cicilan tercatat',
      description: input.wallet_id
        ? 'Pembayaran tersimpan dan saldo dompet otomatis diperbarui.'
        : 'Pembayaran tercatat tanpa mengubah saldo dompet.',
      variant: 'success',
    });

    await loadDebts({ silent: true });
  };

  const handleConfirmDeleteDebt = async () => {
    if (!deletingDebt) return;
    setIsMutating(true);
    setErrorMessage(null);
    try {
      const targetName = deletingDebt.person_name;
      await repository.debts.deleteDebt(deletingDebt.id);
      setDeletingDebt(null);
      showToast({
        title: 'Catatan dihapus',
        description: `Catatan "${targetName}" dihapus dan saldo dompet terkait telah dipulihkan.`,
        variant: 'info',
      });
      await loadDebts({ silent: true });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menghapus catatan.',
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmDeletePayment = async () => {
    if (!deletingPaymentTarget) return;
    setIsMutating(true);
    setErrorMessage(null);
    try {
      await repository.debts.deletePayment(deletingPaymentTarget.payment.id);
      setDeletingPaymentTarget(null);
      showToast({
        title: 'Cicilan dihapus',
        description:
          'Sisa tagihan dihitung ulang dan saldo dompet terkait telah dikembalikan.',
        variant: 'info',
      });
      await loadDebts({ silent: true });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menghapus riwayat cicilan.',
      );
    } finally {
      setIsMutating(false);
    }
  };

  const deleteDebtImpacts = useMemo(() => {
    if (!deletingDebt) return [];
    const childPayments = paymentsByDebtId.get(deletingDebt.id) ?? [];
    return calculateDeleteDebtWalletImpacts(deletingDebt, childPayments, wallets);
  }, [deletingDebt, paymentsByDebtId, wallets]);

  const deleteDebtChildPaymentsCount = deletingDebt
    ? (paymentsByDebtId.get(deletingDebt.id)?.length ?? 0)
    : 0;

  const FILTER_TABS: {
    value: DebtFilterTab;
    label: string;
    count: number;
  }[] = [
    { value: 'receivable', label: 'Piutang', count: kpi.recCount },
    { value: 'payable', label: 'Hutang & PayLater', count: kpi.payCount },
    { value: 'paid', label: 'Lunas', count: kpi.paidCount },
  ];

  const defaultCreateType =
    filterTab === 'payable' ? 'payable' : 'receivable';

  return (
    <div className="space-y-5">
      {/* 2 Kartu KPI Ringkasan */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-36 rounded-2xl bg-surface-elevated animate-pulse" />
          <div className="h-36 rounded-2xl bg-surface-elevated animate-pulse" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Kartu KPI 1: Total Piutang Aktif (Emerald/Teal) */}
          <Card variant="accent">
            <CardHeader className="mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-surface/20 flex items-center justify-center shrink-0">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider opacity-90 truncate">
                  Total Piutang Aktif
                </span>
              </div>
              <Badge
                variant="neutral"
                className="bg-surface/90 text-primary border-border-strong font-numeric shrink-0"
              >
                {kpi.recCount} aktif
              </Badge>
            </CardHeader>

            <p className="text-2xl sm:text-3xl font-bold font-numeric tracking-tight">
              {kpi.recIdr === 0 && kpi.recUsd > 0
                ? formatUSD(kpi.recUsd)
                : formatIDR(kpi.recIdr)}
            </p>

            {kpi.recUsd > 0 && kpi.recIdr > 0 && (
              <div className="mt-1.5 flex items-center gap-2">
                <Badge
                  variant="neutral"
                  mono
                  className="bg-surface/90 text-primary border-border-strong"
                >
                  USD
                </Badge>
                <span className="text-sm font-bold font-numeric">
                  {formatUSD(kpi.recUsd)}
                </span>
              </div>
            )}

            <p className="text-xs font-medium opacity-85 mt-2">
              Uangmu yang sedang dipinjam{' '}
              <span className="font-semibold font-numeric">
                {kpi.recPeopleCount} orang
              </span>
            </p>
          </Card>

          {/* Kartu KPI 2: Total Hutang / PayLater Aktif (Amber/Rose) */}
          <Card variant="streak">
            <CardHeader className="mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-expense-soft text-expense border border-expense/30 flex items-center justify-center shrink-0">
                  <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider text-secondary truncate">
                  Total Hutang / PayLater Aktif
                </span>
              </div>
              <Badge
                variant={kpi.payOverdueCount > 0 ? 'expense' : 'streak'}
                className="font-numeric shrink-0"
              >
                {kpi.payOverdueCount > 0
                  ? `${kpi.payOverdueCount} jatuh tempo`
                  : `${kpi.payCount} aktif`}
              </Badge>
            </CardHeader>

            <p className="text-2xl sm:text-3xl font-bold font-numeric tracking-tight text-expense">
              {kpi.payIdr === 0 && kpi.payUsd > 0
                ? formatUSD(kpi.payUsd)
                : formatIDR(kpi.payIdr)}
            </p>

            {kpi.payUsd > 0 && kpi.payIdr > 0 && (
              <div className="mt-1.5 flex items-center gap-2">
                <Badge variant="transfer" mono>
                  USD
                </Badge>
                <span className="text-sm font-bold font-numeric text-expense">
                  {formatUSD(kpi.payUsd)}
                </span>
              </div>
            )}

            <p className="text-xs font-medium text-secondary mt-2">
              Tagihan aktif ke{' '}
              <span className="font-semibold font-numeric text-primary">
                {kpi.payPeopleCount} pihak / penyedia
              </span>
            </p>
          </Card>
        </div>
      )}

      {/* Notifikasi Error */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl bg-expense-soft border border-expense/40 px-4 py-3 text-xs sm:text-sm font-medium text-expense flex items-center justify-between gap-3"
        >
          <span>{errorMessage}</span>
          <Button variant="ghost" size="sm" onClick={() => void loadDebts()}>
            Muat Ulang
          </Button>
        </div>
      )}

      {/* Toolbar Filter, Toggle Per Catatan / Per Orang, & Tombol + Catat */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter status hutang dan piutang"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-surface-elevated border border-border-subtle self-start"
        >
          {FILTER_TABS.map((tab) => {
            const active = filterTab === tab.value;
            return (
              <button
                key={tab.value}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setFilterTab(tab.value)}
                className={[
                  'relative px-3.5 py-1.5 rounded-full text-xs sm:text-sm transition-colors inline-flex items-center gap-1.5 cursor-pointer',
                  active
                    ? 'text-primary font-semibold'
                    : 'text-secondary hover:text-primary font-medium',
                ].join(' ')}
              >
                {active && (
                  <motion.span
                    layoutId="debt-filter-pill"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-surface border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
                <span className="relative z-10 font-numeric text-[11px] px-1.5 py-0.2 rounded-full bg-surface-elevated text-secondary border border-border-subtle">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Toggle Mode Tampilan + Tombol Catat */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5">
          <div
            role="group"
            aria-label="Mode tampilan daftar hutang dan piutang"
            className="inline-flex items-center p-1 rounded-xl bg-surface-elevated border border-border-subtle"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'records'}
              onClick={() => setViewMode('records')}
              className={[
                'px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer',
                viewMode === 'records'
                  ? 'bg-surface text-primary border border-border-strong shadow-[var(--shadow-neo)]'
                  : 'text-secondary hover:text-primary border border-transparent',
              ].join(' ')}
            >
              <LayoutList className="h-3.5 w-3.5" aria-hidden="true" />
              Per Catatan
            </button>

            <button
              type="button"
              aria-pressed={viewMode === 'person'}
              onClick={() => setViewMode('person')}
              className={[
                'px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer',
                viewMode === 'person'
                  ? 'bg-surface text-primary border border-border-strong shadow-[var(--shadow-neo)]'
                  : 'text-secondary hover:text-primary border border-transparent',
              ].join(' ')}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Per Orang
            </button>
          </div>

          <Button
            variant="primary"
            size="md"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={handleOpenCreate}
          >
            Catat Hutang / Piutang
          </Button>
        </div>
      </div>

      {/* Daftar Catatan / Kelompok Per Orang */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="h-48 rounded-2xl bg-surface-elevated animate-pulse"
            />
          ))}
        </div>
      ) : filteredDebts.length === 0 ? (
        <Card variant="subtle" className="py-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-surface-elevated border border-border-subtle flex items-center justify-center text-muted mx-auto mb-3">
            <HandCoins className="h-7 w-7" aria-hidden="true" />
          </div>
          <h3 className="text-base font-bold text-primary">
            {filterTab === 'receivable'
              ? 'Belum ada piutang aktif'
              : filterTab === 'payable'
                ? 'Tidak ada hutang atau tagihan PayLater aktif'
                : 'Belum ada catatan yang lunas'}
          </h3>
          <p className="text-sm text-secondary mt-1 max-w-md mx-auto">
            {filterTab === 'paid'
              ? 'Catatan piutang atau hutang yang sudah dilunasi penuh akan otomatis berpindah ke tab ini.'
              : 'Catat pinjaman ke teman maupun tagihan PayLater agar saldo dompet tetap akurat dan jatuh tempo terpantau di Kalender.'}
          </p>
          {filterTab !== 'paid' && (
            <div className="mt-4">
              <Button
                variant="primary"
                size="md"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={handleOpenCreate}
              >
                Catat Hutang / Piutang
              </Button>
            </div>
          )}
        </Card>
      ) : viewMode === 'records' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {filteredDebts.map((debt, idx) => (
            <StaggerItem key={debt.id} index={idx}>
              <DebtCard
                debt={debt}
                payments={paymentsByDebtId.get(debt.id) ?? []}
                walletMap={walletMap}
                onRecordPayment={setPayingDebt}
                onEdit={handleOpenEdit}
                onDelete={setDeletingDebt}
                onDeletePayment={(payment, targetDebt) =>
                  setDeletingPaymentTarget({ payment, debt: targetDebt })
                }
                isBusy={isMutating}
              />
            </StaggerItem>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {personGroups.map((group, idx) => {
            const isExpanded = !collapsedGroups[group.key];
            const initials = group.displayName
              .split(' ')
              .filter(Boolean)
              .map((part) => part[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();
            const nearestUrgency = group.nearestDueDate
              ? getDueDateUrgency(group.nearestDueDate, 'open')
              : null;

            return (
              <StaggerItem key={group.key} index={idx}>
                <Card variant="default" padding="none" className="overflow-hidden">
                  {/* Header Kelompok Per Orang */}
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedGroups((prev) => ({
                        ...prev,
                        [group.key]: !prev[group.key],
                      }))
                    }
                    aria-expanded={isExpanded}
                    className="w-full p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-surface-elevated/45 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-11 h-11 rounded-xl bg-accent-soft text-accent border border-accent/30 flex items-center justify-center text-sm font-extrabold shrink-0">
                        {initials || 'N'}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-primary truncate">
                            {group.displayName}
                          </h3>
                          <Badge variant="neutral" className="font-numeric">
                            {group.debts.length} catatan
                          </Badge>
                          {nearestUrgency && nearestUrgency.kind !== 'none' && (
                            <Badge
                              variant={
                                nearestUrgency.kind === 'overdue'
                                  ? 'expense'
                                  : nearestUrgency.kind === 'today' ||
                                      nearestUrgency.kind === 'soon'
                                    ? 'streak'
                                    : 'neutral'
                              }
                              className="text-[11px] font-numeric"
                            >
                              <CalendarClock className="h-3 w-3" />
                              {nearestUrgency.label}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted mt-0.5 font-numeric">
                          {filterTab === 'paid'
                            ? 'Total yang telah dilunasi'
                            : 'Akumulasi sisa dari seluruh catatan aktif'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 ml-auto">
                      <div className="text-right">
                        {group.hasIdr && (
                          <p
                            className={[
                              'text-base sm:text-lg font-extrabold font-numeric',
                              filterTab === 'payable'
                                ? 'text-expense'
                                : 'text-income',
                            ].join(' ')}
                          >
                            {formatIDR(
                              filterTab === 'paid'
                                ? group.totalIdr
                                : group.remainingIdr,
                            )}
                          </p>
                        )}
                        {group.hasUsd && (
                          <p
                            className={[
                              'text-sm font-bold font-numeric',
                              filterTab === 'payable'
                                ? 'text-expense'
                                : 'text-income',
                            ].join(' ')}
                          >
                            {formatUSD(
                              filterTab === 'paid'
                                ? group.totalUsd
                                : group.remainingUsd,
                            )}
                          </p>
                        )}
                      </div>

                      <span className="w-8 h-8 rounded-lg bg-surface-elevated border border-border-subtle flex items-center justify-center text-secondary shrink-0">
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                    </div>
                  </button>

                  {/* Rincian Catatan Milik Orang Ini */}
                  {isExpanded && (
                    <div className="p-4 sm:p-5 pt-0 border-t border-border-subtle bg-surface-slot/60">
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 pt-4 items-start">
                        {group.debts.map((debt) => (
                          <DebtCard
                            key={debt.id}
                            debt={debt}
                            payments={paymentsByDebtId.get(debt.id) ?? []}
                            walletMap={walletMap}
                            onRecordPayment={setPayingDebt}
                            onEdit={handleOpenEdit}
                            onDelete={setDeletingDebt}
                            onDeletePayment={(payment, targetDebt) =>
                              setDeletingPaymentTarget({
                                payment,
                                debt: targetDebt,
                              })
                            }
                            isBusy={isMutating}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              </StaggerItem>
            );
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Hutang & Piutang */}
      <DebtFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        debt={editingDebt}
        defaultType={defaultCreateType}
        wallets={wallets}
        onSubmit={handleFormSubmit}
      />

      {/* Modal Catat Pembayaran / Cicilan */}
      <DebtPaymentModal
        isOpen={Boolean(payingDebt)}
        onClose={() => setPayingDebt(null)}
        debt={payingDebt}
        wallets={wallets}
        onSubmit={handleAddPayment}
      />

      {/* Modal Konfirmasi Hapus Hutang / Piutang (dengan penjelasan efek pemulihan saldo dompet) */}
      <Modal
        isOpen={Boolean(deletingDebt)}
        onClose={() => {
          if (!isMutating) setDeletingDebt(null);
        }}
        title="Hapus Catatan Hutang / Piutang?"
        description={
          deletingDebt
            ? `${deletingDebt.person_name} · ${formatCurrency(deletingDebt.total_amount, deletingDebt.currency)}`
            : undefined
        }
        size="sm"
      >
        {deletingDebt && (
          <div className="space-y-4">
            <div className="rounded-xl bg-expense-soft border border-expense/40 p-3.5 flex items-start gap-2.5">
              <AlertTriangle
                className="h-4 w-4 text-expense shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="text-xs leading-relaxed text-secondary space-y-1.5">
                <p className="font-bold text-expense">
                  Tindakan ini akan menghapus catatan secara permanen
                  {deleteDebtChildPaymentsCount > 0
                    ? ` beserta ${deleteDebtChildPaymentsCount} riwayat cicilannya.`
                    : '.'}
                </p>

                {deleteDebtImpacts.length > 0 ? (
                  <div className="space-y-1 pt-0.5">
                    <p className="font-semibold text-primary">
                      Efek pengembalian saldo dompet otomatis:
                    </p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {deleteDebtImpacts.map((impact) => (
                        <li key={impact.walletId} className="font-numeric">
                          <span className="font-semibold text-primary">
                            {impact.walletName}
                          </span>
                          :{' '}
                          <span
                            className={
                              impact.delta > 0
                                ? 'font-bold text-income'
                                : 'font-bold text-expense'
                            }
                          >
                            {formatCurrency(impact.delta, impact.currency, {
                              showSign: true,
                            })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p>
                    Saldo dompet tidak akan berubah bersih karena catatan ini
                    tidak menyisakan perubahan saldo dompet.
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                disabled={isMutating}
                onClick={() => setDeletingDebt(null)}
              >
                Batal
              </Button>
              <Button
                variant="danger"
                isLoading={isMutating}
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={() => void handleConfirmDeleteDebt()}
              >
                Hapus Catatan
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Konfirmasi Hapus Cicilan */}
      <Modal
        isOpen={Boolean(deletingPaymentTarget)}
        onClose={() => {
          if (!isMutating) setDeletingPaymentTarget(null);
        }}
        title="Hapus Riwayat Cicilan?"
        size="sm"
      >
        {deletingPaymentTarget && (
          <div className="space-y-4">
            <div className="rounded-xl bg-expense-soft border border-expense/40 p-3.5 flex items-start gap-2.5">
              <AlertTriangle
                className="h-4 w-4 text-expense shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="text-xs leading-relaxed text-secondary space-y-1">
                <p className="font-bold text-primary font-numeric">
                  {formatCurrency(
                    deletingPaymentTarget.payment.amount,
                    deletingPaymentTarget.debt.currency,
                  )}{' '}
                  · {formatDisplayDate(deletingPaymentTarget.payment.payment_date)}
                </p>
                <p>
                  Sisa tagihan{' '}
                  <span className="font-semibold text-primary">
                    {deletingPaymentTarget.debt.person_name}
                  </span>{' '}
                  akan bertambah kembali sebesar nominal tersebut.
                </p>
                {deletingPaymentTarget.payment.wallet_id && (
                  <p>
                    Saldo dompet{' '}
                    <span className="font-semibold text-primary">
                      {walletMap.get(deletingPaymentTarget.payment.wallet_id)
                        ?.name ?? 'terkait'}
                    </span>{' '}
                    akan otomatis dikembalikan sebesar{' '}
                    <span className="font-bold font-numeric text-primary">
                      {formatCurrency(
                        deletingPaymentTarget.payment.debt_type === 'receivable'
                          ? -deletingPaymentTarget.payment.amount
                          : deletingPaymentTarget.payment.amount,
                        deletingPaymentTarget.debt.currency,
                        { showSign: true },
                      )}
                    </span>
                    .
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                disabled={isMutating}
                onClick={() => setDeletingPaymentTarget(null)}
              >
                Batal
              </Button>
              <Button
                variant="danger"
                isLoading={isMutating}
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={() => void handleConfirmDeletePayment()}
              >
                Hapus Cicilan
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
