import { roundMoney } from '../lib/currency';
import {
  formatDisplayDate,
  getTodayDateString,
  parseLocalDate,
} from '../lib/date';
import type {
  CalendarDebtEvent,
  CurrencyCode,
  Debt,
  DebtPayment,
  DebtStatus,
  Wallet,
} from '../types';

export function getDebtRemaining(
  debt: Pick<Debt, 'total_amount' | 'paid_amount'>,
): number {
  return roundMoney(Math.max(0, debt.total_amount - debt.paid_amount));
}

export function getDebtProgressPercent(
  debt: Pick<Debt, 'total_amount' | 'paid_amount'>,
): number {
  if (debt.total_amount <= 0) return 0;
  const pct = (debt.paid_amount / debt.total_amount) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export interface DueDateUrgency {
  kind: 'overdue' | 'today' | 'soon' | 'upcoming' | 'none';
  daysDiff: number;
  label: string;
}

export function getDueDateUrgency(
  dueDate: string | null,
  status: DebtStatus,
  today: string = getTodayDateString(),
): DueDateUrgency {
  if (!dueDate) {
    return { kind: 'none', daysDiff: 0, label: '' };
  }

  if (status === 'paid') {
    return {
      kind: 'none',
      daysDiff: 0,
      label: `Jatuh tempo ${formatDisplayDate(dueDate)}`,
    };
  }

  const dueMs = parseLocalDate(dueDate).getTime();
  const todayMs = parseLocalDate(today).getTime();
  const daysDiff = Math.round((dueMs - todayMs) / 86_400_000);

  if (daysDiff < 0) {
    return {
      kind: 'overdue',
      daysDiff,
      label: `Lewat ${Math.abs(daysDiff)} hari · ${formatDisplayDate(dueDate)}`,
    };
  }
  if (daysDiff === 0) {
    return {
      kind: 'today',
      daysDiff: 0,
      label: 'Jatuh tempo hari ini',
    };
  }
  if (daysDiff <= 3) {
    return {
      kind: 'soon',
      daysDiff,
      label: `${daysDiff} hari lagi · ${formatDisplayDate(dueDate)}`,
    };
  }
  return {
    kind: 'upcoming',
    daysDiff,
    label: `Jatuh tempo ${formatDisplayDate(dueDate)}`,
  };
}

export interface DebtWalletImpactItem {
  walletId: string;
  walletName: string;
  currency: CurrencyCode;
  delta: number;
}

/**
 * Menghitung efek pemulihan saldo bersih per dompet apabila sebuah catatan
 * hutang/piutang beserta seluruh riwayat cicilannya dihapus.
 */
export function calculateDeleteDebtWalletImpacts(
  debt: Debt,
  payments: DebtPayment[],
  wallets: Wallet[],
): DebtWalletImpactItem[] {
  const deltaByWallet = new Map<string, number>();

  const addDelta = (walletId: string | null, amount: number) => {
    if (!walletId) return;
    const prev = deltaByWallet.get(walletId) ?? 0;
    deltaByWallet.set(walletId, roundMoney(prev + amount));
  };

  // Pembatalan efek pencatatan awal (jika affect_wallet aktif)
  if (debt.affect_wallet && debt.wallet_id) {
    // Piutang awal mengurangi dompet -> hapus mengembalikan (+total)
    // Hutang awal menambah dompet -> hapus mengurangi (-total)
    const sign = debt.type === 'receivable' ? 1 : -1;
    addDelta(debt.wallet_id, sign * debt.total_amount);
  }

  // Pembatalan efek tiap cicilan (ON DELETE CASCADE)
  for (const payment of payments) {
    if (!payment.wallet_id) continue;
    // Cicilan piutang menambah dompet -> hapus mengurangi (-amount)
    // Cicilan hutang mengurangi dompet -> hapus mengembalikan (+amount)
    const sign = payment.debt_type === 'receivable' ? -1 : 1;
    addDelta(payment.wallet_id, sign * payment.amount);
  }

  const walletMap = new Map(wallets.map((w) => [w.id, w]));
  const items: DebtWalletImpactItem[] = [];

  for (const [walletId, delta] of deltaByWallet.entries()) {
    if (delta === 0) continue;
    const wallet = walletMap.get(walletId);
    items.push({
      walletId,
      walletName: wallet?.name ?? 'Dompet terhubung',
      currency: wallet?.currency ?? debt.currency,
      delta,
    });
  }

  return items;
}

export interface DebtPersonGroup {
  key: string;
  displayName: string;
  debts: Debt[];
  remainingIdr: number;
  remainingUsd: number;
  totalIdr: number;
  totalUsd: number;
  paidIdr: number;
  paidUsd: number;
  hasIdr: boolean;
  hasUsd: boolean;
  nearestDueDate: string | null;
  overdueCount: number;
  dueTodayCount: number;
}

/**
 * Mengelompokkan daftar catatan berdasarkan `person_name` secara case-insensitive
 * dengan total IDR dan USD terpisah agar tidak pernah tercampur.
 */
export function groupDebtsByPerson(
  debts: Debt[],
  today: string = getTodayDateString(),
): DebtPersonGroup[] {
  const map = new Map<string, DebtPersonGroup>();

  for (const debt of debts) {
    const trimmed = debt.person_name.trim();
    const key = trimmed.toLowerCase();
    const remaining = getDebtRemaining(debt);

    let group = map.get(key);
    if (!group) {
      group = {
        key,
        displayName: trimmed || debt.person_name,
        debts: [],
        remainingIdr: 0,
        remainingUsd: 0,
        totalIdr: 0,
        totalUsd: 0,
        paidIdr: 0,
        paidUsd: 0,
        hasIdr: false,
        hasUsd: false,
        nearestDueDate: null,
        overdueCount: 0,
        dueTodayCount: 0,
      };
      map.set(key, group);
    }

    group.debts.push(debt);

    if (debt.currency === 'USD') {
      group.hasUsd = true;
      group.remainingUsd = roundMoney(group.remainingUsd + remaining);
      group.totalUsd = roundMoney(group.totalUsd + debt.total_amount);
      group.paidUsd = roundMoney(group.paidUsd + debt.paid_amount);
    } else {
      group.hasIdr = true;
      group.remainingIdr = roundMoney(group.remainingIdr + remaining);
      group.totalIdr = roundMoney(group.totalIdr + debt.total_amount);
      group.paidIdr = roundMoney(group.paidIdr + debt.paid_amount);
    }

    if (debt.status !== 'paid' && debt.due_date) {
      if (debt.due_date < today) {
        group.overdueCount += 1;
      } else if (debt.due_date === today) {
        group.dueTodayCount += 1;
      }
      if (!group.nearestDueDate || debt.due_date < group.nearestDueDate) {
        group.nearestDueDate = debt.due_date;
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.overdueCount !== a.overdueCount) {
      return b.overdueCount - a.overdueCount;
    }
    if (b.dueTodayCount !== a.dueTodayCount) {
      return b.dueTodayCount - a.dueTodayCount;
    }
    const remCmp = b.remainingIdr - a.remainingIdr;
    if (remCmp !== 0) return remCmp;
    const usdCmp = b.remainingUsd - a.remainingUsd;
    if (usdCmp !== 0) return usdCmp;
    return a.displayName.localeCompare(b.displayName, 'id');
  });
}

/**
 * Membangun peta tanggal 'YYYY-MM-DD' -> daftar kejadian Hutang & Piutang
 * untuk penanda kalender & panel Rincian Tanggal:
 * - `debt_date` selalu ditandai sebagai tanggal pencatatan
 * - `due_date` ditandai apabila catatan belum lunas (`status !== 'paid'`)
 */
export function buildCalendarDebtEventsMap(
  debts: Debt[],
): Map<string, CalendarDebtEvent[]> {
  const eventsByDate = new Map<string, CalendarDebtEvent[]>();

  const upsertEvent = (
    date: string,
    debt: Debt,
    flag: 'recorded' | 'due',
  ) => {
    let list = eventsByDate.get(date);
    if (!list) {
      list = [];
      eventsByDate.set(date, list);
    }

    const existing = list.find((item) => item.debt.id === debt.id);
    if (existing) {
      if (flag === 'recorded') existing.isRecordedDate = true;
      if (flag === 'due') existing.isDueDate = true;
    } else {
      list.push({
        debt,
        isRecordedDate: flag === 'recorded',
        isDueDate: flag === 'due',
      });
    }
  };

  for (const debt of debts) {
    if (debt.debt_date) {
      upsertEvent(debt.debt_date, debt, 'recorded');
    }
    if (debt.due_date && debt.status !== 'paid') {
      upsertEvent(debt.due_date, debt, 'due');
    }
  }

  // Urutkan tiap tanggal: jatuh tempo di atas, lalu hutang/piutang terbaru
  for (const list of eventsByDate.values()) {
    list.sort((a, b) => {
      if (a.isDueDate !== b.isDueDate) return a.isDueDate ? -1 : 1;
      if (a.debt.type !== b.debt.type) {
        return a.debt.type === 'payable' ? -1 : 1;
      }
      return a.debt.person_name.localeCompare(b.debt.person_name, 'id');
    });
  }

  return eventsByDate;
}
