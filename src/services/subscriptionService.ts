import { roundMoney } from '../lib/currency';
import {
  addDays,
  addMonths,
  addYears,
  getTodayDateString,
  parseLocalDate,
  toLocalDateString,
} from '../lib/date';
import type {
  Category,
  Subscription,
  SubscriptionBillingCycle,
} from '../types';

export const BILLING_CYCLE_LABELS: Record<SubscriptionBillingCycle, string> = {
  weekly: 'Mingguan',
  monthly: 'Bulanan',
  yearly: 'Tahunan',
};

export const BILLING_CYCLE_SUFFIXES: Record<SubscriptionBillingCycle, string> = {
  weekly: '/minggu',
  monthly: '/bulan',
  yearly: '/tahun',
};

export const BILLING_CYCLE_SHORT_SUFFIXES: Record<
  SubscriptionBillingCycle,
  string
> = {
  weekly: '/mgg',
  monthly: '/bln',
  yearly: '/thn',
};

export const DEFAULT_SUBSCRIPTION_REMINDER_DAYS = 3;

/**
 * Mengonversi nominal siklus langganan ke estimasi biaya rutin per bulan:
 * - weekly  : amount * 52 / 12
 * - monthly : amount * 1
 * - yearly  : amount / 12
 */
export function toMonthlyEquivalent(
  amount: number,
  cycle: SubscriptionBillingCycle,
): number {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  if (cycle === 'weekly') {
    return (safeAmount * 52) / 12;
  }
  if (cycle === 'yearly') {
    return safeAmount / 12;
  }
  return safeAmount;
}

/**
 * Memajukan tanggal tagihan berikutnya tepat 1 siklus (selaras dengan RPC PostgreSQL):
 * - weekly  : +7 hari
 * - monthly : +1 bulan (aman terhadap akhir bulan seperti 31 Jan -> 28/29 Feb)
 * - yearly  : +1 tahun (aman terhadap 29 Feb -> 28 Feb)
 */
export function advanceBillingDate(
  dateStr: string,
  cycle: SubscriptionBillingCycle,
): string {
  if (cycle === 'weekly') {
    return addDays(dateStr, 7);
  }
  if (cycle === 'yearly') {
    return addYears(dateStr, 1);
  }
  return addMonths(dateStr, 1);
}

/**
 * Memundurkan tanggal tagihan tepat 1 siklus dengan penanganan aman akhir bulan
 * (mis. 31 Mar - 1 bulan -> 28/29 Feb, 31 Mei - 1 bulan -> 30 Apr, 29 Feb - 1 tahun -> 28 Feb):
 * - weekly  : -7 hari
 * - monthly : -1 bulan
 * - yearly  : -1 tahun
 */
export function subtractBillingCycle(
  dateStr: string,
  cycle: SubscriptionBillingCycle,
): string {
  if (cycle === 'weekly') {
    return addDays(dateStr, -7);
  }
  if (cycle === 'yearly') {
    return addYears(dateStr, -1);
  }
  return addMonths(dateStr, -1);
}

export interface SubscriptionPaymentLockInfo {
  /** Tanggal tenggat periode saat ini/sebelumnya (next_billing_date - 1 siklus) */
  prevDueDate: string;
  /** Tanggal mulai terbukanya tombol Catat Bayar periode berikutnya (prevDueDate + 1 hari) */
  unlockDate: string;
  /** True jika periode saat ini sudah lunas dibayar (today < unlockDate) */
  isCurrentPeriodPaid: boolean;
  /** True jika langganan aktif dan tombol Catat Bayar dikunci (today < unlockDate) */
  isLocked: boolean;
  /** True jika langganan aktif dan tombol Catat Bayar boleh digunakan (today >= unlockDate) */
  canRecordPayment: boolean;
}

/**
 * Menghitung status penguncian tombol "Catat Bayar" berdasarkan akhir periode tenggat saat ini:
 * - prevDueDate = next_billing_date - 1 siklus (weekly -7 hari, monthly -1 bulan, yearly -1 tahun)
 * - unlockDate  = prevDueDate + 1 hari
 * - Jika today < unlockDate: periode saat ini sudah lunas -> tombol Catat Bayar terkunci.
 * - Jika today >= unlockDate (dan status active): tombol Catat Bayar aktif normal.
 */
export function getSubscriptionPaymentLock(
  subscription: Pick<
    Subscription,
    'next_billing_date' | 'billing_cycle' | 'status'
  >,
  today: string = getTodayDateString(),
): SubscriptionPaymentLockInfo {
  const prevDueDate = subtractBillingCycle(
    subscription.next_billing_date,
    subscription.billing_cycle,
  );
  const unlockDate = addDays(prevDueDate, 1);
  const normalizedToday = toLocalDateString(parseLocalDate(today));
  const isCurrentPeriodPaid = normalizedToday < unlockDate;
  const isActive = subscription.status === 'active';

  return {
    prevDueDate,
    unlockDate,
    isCurrentPeriodPaid,
    isLocked: isActive && isCurrentPeriodPaid,
    canRecordPayment: isActive && !isCurrentPeriodPaid,
  };
}

export interface SubscriptionUrgency {
  kind: 'paused' | 'paid' | 'overdue' | 'today' | 'soon' | 'upcoming';
  daysDiff: number;
  label: string;
}

/**
 * Menghitung badge status/countdown untuk kartu langganan:
 * "Dijeda", "Lunas periode ini", "Terlewat X hari", "Hari ini", atau "X hari lagi".
 */
export function getSubscriptionUrgency(
  subscription: Pick<
    Subscription,
    'next_billing_date' | 'billing_cycle' | 'status'
  >,
  today: string = getTodayDateString(),
): SubscriptionUrgency {
  if (subscription.status === 'paused') {
    return {
      kind: 'paused',
      daysDiff: 0,
      label: 'Dijeda',
    };
  }

  const nextMs = parseLocalDate(subscription.next_billing_date).getTime();
  const todayMs = parseLocalDate(today).getTime();
  const daysDiff = Math.round((nextMs - todayMs) / 86_400_000);

  const paymentLock = getSubscriptionPaymentLock(subscription, today);
  if (paymentLock.isLocked) {
    return {
      kind: 'paid',
      daysDiff,
      label: 'Lunas periode ini',
    };
  }

  if (daysDiff < 0) {
    return {
      kind: 'overdue',
      daysDiff,
      label: `Terlewat ${Math.abs(daysDiff)} hari`,
    };
  }

  if (daysDiff === 0) {
    return {
      kind: 'today',
      daysDiff: 0,
      label: 'Hari ini',
    };
  }

  if (daysDiff <= DEFAULT_SUBSCRIPTION_REMINDER_DAYS) {
    return {
      kind: 'soon',
      daysDiff,
      label: `${daysDiff} hari lagi`,
    };
  }

  return {
    kind: 'upcoming',
    daysDiff,
    label: `${daysDiff} hari lagi`,
  };
}

export interface SubscriptionMonthlySummary {
  idrMonthly: number;
  idrActiveCount: number;
  usdMonthly: number;
  usdActiveCount: number;
  activeCount: number;
  pausedCount: number;
  totalCount: number;
  dueSoonOrOverdueCount: number;
}

/**
 * Menghitung ringkasan estimasi rutin bulanan terpisah untuk IDR & USD
 * khusus langganan berstatus `active`.
 */
export function calculateSubscriptionMonthlySummary(
  subscriptions: Subscription[],
  today: string = getTodayDateString(),
): SubscriptionMonthlySummary {
  let idrRaw = 0;
  let idrActiveCount = 0;
  let usdRaw = 0;
  let usdActiveCount = 0;
  let pausedCount = 0;
  let dueSoonOrOverdueCount = 0;

  for (const sub of subscriptions) {
    if (sub.status !== 'active') {
      pausedCount += 1;
      continue;
    }

    const monthly = toMonthlyEquivalent(sub.amount, sub.billing_cycle);
    if (sub.currency === 'USD') {
      usdRaw += monthly;
      usdActiveCount += 1;
    } else {
      idrRaw += monthly;
      idrActiveCount += 1;
    }

    const urgency = getSubscriptionUrgency(sub, today);
    if (
      urgency.kind === 'overdue' ||
      urgency.kind === 'today' ||
      urgency.kind === 'soon'
    ) {
      dueSoonOrOverdueCount += 1;
    }
  }

  return {
    idrMonthly: Math.round(idrRaw),
    idrActiveCount,
    usdMonthly: roundMoney(usdRaw),
    usdActiveCount,
    activeCount: idrActiveCount + usdActiveCount,
    pausedCount,
    totalCount: subscriptions.length,
    dueSoonOrOverdueCount,
  };
}

/**
 * Mengurutkan daftar langganan berdasarkan `next_billing_date` terdekat.
 */
export function sortSubscriptionsByNextBillingDate(
  subscriptions: Subscription[],
): Subscription[] {
  return subscriptions.slice().sort((a, b) => {
    const dateCmp = a.next_billing_date.localeCompare(b.next_billing_date);
    if (dateCmp !== 0) return dateCmp;
    if (a.status !== b.status) {
      return a.status === 'active' ? -1 : 1;
    }
    return a.name.localeCompare(b.name, 'id');
  });
}

/**
 * Mencari ID sub-kategori pengeluaran "Langganan Digital" secara otomatis
 * sebagai default saat membuat langganan baru.
 */
export function findDefaultSubscriptionCategoryId(
  categories: Category[],
): string {
  const expenseCategories = categories.filter((c) => c.type === 'expense');

  const exactSub = expenseCategories.find(
    (c) =>
      c.parent_id !== null &&
      c.name.trim().toLowerCase() === 'langganan digital',
  );
  if (exactSub) return exactSub.id;

  const exactAny = expenseCategories.find(
    (c) => c.name.trim().toLowerCase() === 'langganan digital',
  );
  if (exactAny) return exactAny.id;

  const partial = expenseCategories.find((c) =>
    c.name.trim().toLowerCase().includes('langganan'),
  );
  return partial?.id ?? '';
}

/**
 * Membangun peta tanggal 'YYYY-MM-DD' -> daftar langganan berstatus `active`
 * berdasarkan `next_billing_date` untuk tampilan Kalender Arus Kas.
 */
export function buildCalendarSubscriptionsMap(
  subscriptions: Subscription[],
): Map<string, Subscription[]> {
  const map = new Map<string, Subscription[]>();

  for (const sub of subscriptions) {
    if (sub.status !== 'active' || !sub.next_billing_date) continue;
    const list = map.get(sub.next_billing_date);
    if (list) {
      list.push(sub);
    } else {
      map.set(sub.next_billing_date, [sub]);
    }
  }

  for (const list of map.values()) {
    list.sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }

  return map;
}
