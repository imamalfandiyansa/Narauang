import {
  convertToIDR,
  DEFAULT_USD_TO_IDR_RATE,
  roundMoney,
} from '../lib/currency';
import {
  getMonthRange,
  getWeekRange,
  parseLocalDate,
  WEEKDAY_LABELS_ID,
  type LocalDateRange,
} from '../lib/date';
import type {
  AnalyticsCurrencyFilter,
  AnalyticsFilter,
  AnalyticsPeriod,
  CashflowChartPoint,
  CategoryBreakdownItem,
  CategoryType,
  CurrencyCode,
  TransactionWithRelations,
} from '../types';

export function getAnalyticsDateRange(
  period: AnalyticsPeriod,
  referenceDate: string,
): LocalDateRange {
  return period === 'weekly'
    ? getWeekRange(referenceDate)
    : getMonthRange(referenceDate);
}

export function getAnalyticsDisplayCurrency(
  currencyFilter: AnalyticsCurrencyFilter,
): CurrencyCode {
  return currencyFilter === 'USD' ? 'USD' : 'IDR';
}

function normalizeAnalyticsAmount(
  tx: TransactionWithRelations,
  currencyFilter: AnalyticsCurrencyFilter,
  usdToIdrRate: number,
): number {
  if (currencyFilter === 'COMBINED_IDR') {
    return convertToIDR(tx.amount, tx.wallet?.currency ?? 'IDR', usdToIdrRate);
  }
  return tx.amount;
}

/**
 * Menyaring transaksi Pemasukan/Pengeluaran sesuai periode, dompet, & mata uang.
 * Transfer antar dompet pribadi tidak dihitung sebagai pemasukan/pengeluaran.
 */
export function filterCashflowTransactions(
  transactions: TransactionWithRelations[],
  filter: AnalyticsFilter,
): TransactionWithRelations[] {
  const { startDate, endDate } = getAnalyticsDateRange(
    filter.period,
    filter.referenceDate,
  );

  return transactions.filter((tx) => {
    if (tx.type === 'transfer') return false;
    if (tx.transaction_date < startDate || tx.transaction_date > endDate) {
      return false;
    }
    if (filter.walletId !== 'ALL' && tx.wallet_id !== filter.walletId) {
      return false;
    }
    if (
      filter.currency !== 'COMBINED_IDR' &&
      tx.wallet?.currency !== filter.currency
    ) {
      return false;
    }
    return true;
  });
}

export interface IncomeExpenseAnalyticsResult {
  points: CashflowChartPoint[];
  totalIncome: number;
  totalExpense: number;
  net: number;
}

/**
 * Agregasi titik data grafik Pemasukan vs Pengeluaran untuk Recharts.
 * - Mingguan: 7 hari (Sen–Min)
 * - Bulanan: Minggu 1 s.d. Minggu 4/5 dalam bulan acuan
 */
export function buildIncomeExpenseChartData(
  transactions: TransactionWithRelations[],
  filter: AnalyticsFilter,
  usdToIdrRate: number = DEFAULT_USD_TO_IDR_RATE,
): IncomeExpenseAnalyticsResult {
  const filtered = filterCashflowTransactions(transactions, filter);
  const range = getAnalyticsDateRange(filter.period, filter.referenceDate);

  let totalIncome = 0;
  let totalExpense = 0;

  if (filter.period === 'weekly') {
    const bucketMap = new Map<string, CashflowChartPoint>();

    range.days.forEach((dateStr, idx) => {
      bucketMap.set(dateStr, {
        label: WEEKDAY_LABELS_ID[idx] ?? dateStr.slice(8),
        dateKey: dateStr,
        income: 0,
        expense: 0,
      });
    });

    for (const tx of filtered) {
      const point = bucketMap.get(tx.transaction_date);
      if (!point) continue;

      const amount = normalizeAnalyticsAmount(tx, filter.currency, usdToIdrRate);
      if (tx.type === 'income') {
        point.income = roundMoney(point.income + amount);
        totalIncome = roundMoney(totalIncome + amount);
      } else if (tx.type === 'expense') {
        point.expense = roundMoney(point.expense + amount);
        totalExpense = roundMoney(totalExpense + amount);
      }
    }

    return {
      points: Array.from(bucketMap.values()),
      totalIncome,
      totalExpense,
      net: roundMoney(totalIncome - totalExpense),
    };
  }

  // Mode bulanan: pecah menjadi Minggu 1 (1–7), Minggu 2 (8–14), Minggu 3 (15–21), Minggu 4 (22–28), Minggu 5 (29–akhir)
  const totalDays = range.days.length;
  const weekBuckets: {
    startDay: number;
    endDay: number;
    point: CashflowChartPoint;
  }[] = [
    {
      startDay: 1,
      endDay: 7,
      point: {
        label: 'Mg 1',
        dateKey: range.days[0] ?? range.startDate,
        income: 0,
        expense: 0,
      },
    },
    {
      startDay: 8,
      endDay: 14,
      point: {
        label: 'Mg 2',
        dateKey: range.days[7] ?? range.startDate,
        income: 0,
        expense: 0,
      },
    },
    {
      startDay: 15,
      endDay: 21,
      point: {
        label: 'Mg 3',
        dateKey: range.days[14] ?? range.startDate,
        income: 0,
        expense: 0,
      },
    },
    {
      startDay: 22,
      endDay: 28,
      point: {
        label: 'Mg 4',
        dateKey: range.days[21] ?? range.startDate,
        income: 0,
        expense: 0,
      },
    },
  ];

  if (totalDays > 28) {
    weekBuckets.push({
      startDay: 29,
      endDay: totalDays,
      point: {
        label: 'Mg 5',
        dateKey: range.days[28] ?? range.endDate,
        income: 0,
        expense: 0,
      },
    });
  }

  for (const tx of filtered) {
    const dayNum = parseLocalDate(tx.transaction_date).getDate();
    const bucket = weekBuckets.find(
      (b) => dayNum >= b.startDay && dayNum <= b.endDay,
    );
    if (!bucket) continue;

    const amount = normalizeAnalyticsAmount(tx, filter.currency, usdToIdrRate);
    if (tx.type === 'income') {
      bucket.point.income = roundMoney(bucket.point.income + amount);
      totalIncome = roundMoney(totalIncome + amount);
    } else if (tx.type === 'expense') {
      bucket.point.expense = roundMoney(bucket.point.expense + amount);
      totalExpense = roundMoney(totalExpense + amount);
    }
  }

  return {
    points: weekBuckets.map((b) => b.point),
    totalIncome,
    totalExpense,
    net: roundMoney(totalIncome - totalExpense),
  };
}

export interface CategoryBreakdownResult {
  items: CategoryBreakdownItem[];
  totalAmount: number;
}

const UNCATEGORIZED_META = {
  id: 'uncategorized',
  name: 'Tanpa Kategori',
  icon: 'tag',
  color: '#64748B',
};

/**
 * Agregasi Diagram Donut khusus KATEGORI INDUK (sesuai SPEC.md):
 * Setiap transaksi bersub-kategori otomatis digulung ke kategori induknya.
 */
export function buildParentCategoryBreakdown(
  transactions: TransactionWithRelations[],
  filter: AnalyticsFilter,
  usdToIdrRate: number = DEFAULT_USD_TO_IDR_RATE,
  targetType: CategoryType = 'expense',
): CategoryBreakdownResult {
  const filtered = filterCashflowTransactions(transactions, filter).filter(
    (tx) => tx.type === targetType,
  );

  const map = new Map<string, CategoryBreakdownItem>();
  let totalAmount = 0;

  for (const tx of filtered) {
    const amount = normalizeAnalyticsAmount(tx, filter.currency, usdToIdrRate);
    totalAmount = roundMoney(totalAmount + amount);

    const parent = tx.parent_category ?? tx.category ?? null;
    const key = parent?.id ?? UNCATEGORIZED_META.id;

    let entry = map.get(key);
    if (!entry) {
      entry = {
        categoryId: key,
        name: parent?.name ?? UNCATEGORIZED_META.name,
        icon: parent?.icon ?? UNCATEGORIZED_META.icon,
        color: parent?.color ?? UNCATEGORIZED_META.color,
        totalAmount: 0,
        percentage: 0,
        transactionCount: 0,
      };
      map.set(key, entry);
    }

    entry.totalAmount = roundMoney(entry.totalAmount + amount);
    entry.transactionCount += 1;
  }

  const items = Array.from(map.values())
    .map((item) => ({
      ...item,
      percentage:
        totalAmount > 0
          ? Math.round((item.totalAmount / totalAmount) * 1000) / 10
          : 0,
    }))
    .sort((a, b) => b.totalAmount - a.totalAmount);

  return { items, totalAmount };
}

/**
 * Agregasi 2 tingkat (Kategori Induk + rincian Sub-Kategori di dalamnya)
 * untuk panel SubcategoryBreakdown di halaman /categories.
 */
export function buildSubcategoryBreakdown(
  transactions: TransactionWithRelations[],
  filter: AnalyticsFilter,
  usdToIdrRate: number = DEFAULT_USD_TO_IDR_RATE,
  targetType: CategoryType = 'expense',
): CategoryBreakdownResult {
  const filtered = filterCashflowTransactions(transactions, filter).filter(
    (tx) => tx.type === targetType,
  );

  interface ParentAccumulator {
    categoryId: string;
    name: string;
    icon: string;
    color: string;
    totalAmount: number;
    transactionCount: number;
    subMap: Map<string, CategoryBreakdownItem>;
  }

  const parentMap = new Map<string, ParentAccumulator>();
  let grandTotal = 0;

  for (const tx of filtered) {
    const amount = normalizeAnalyticsAmount(tx, filter.currency, usdToIdrRate);
    grandTotal = roundMoney(grandTotal + amount);

    const isSub = Boolean(tx.parent_category && tx.category);
    const parentEntity = tx.parent_category ?? tx.category ?? null;
    const parentKey = parentEntity?.id ?? UNCATEGORIZED_META.id;

    let parentAcc = parentMap.get(parentKey);
    if (!parentAcc) {
      parentAcc = {
        categoryId: parentKey,
        name: parentEntity?.name ?? UNCATEGORIZED_META.name,
        icon: parentEntity?.icon ?? UNCATEGORIZED_META.icon,
        color: parentEntity?.color ?? UNCATEGORIZED_META.color,
        totalAmount: 0,
        transactionCount: 0,
        subMap: new Map<string, CategoryBreakdownItem>(),
      };
      parentMap.set(parentKey, parentAcc);
    }

    parentAcc.totalAmount = roundMoney(parentAcc.totalAmount + amount);
    parentAcc.transactionCount += 1;

    const subKey = isSub
      ? tx.category!.id
      : parentEntity
        ? `${parentKey}__direct`
        : UNCATEGORIZED_META.id;

    let subEntry = parentAcc.subMap.get(subKey);
    if (!subEntry) {
      subEntry = {
        categoryId: subKey,
        name: isSub
          ? tx.category!.name
          : parentEntity
            ? `${parentEntity.name} (Umum)`
            : UNCATEGORIZED_META.name,
        icon: isSub
          ? tx.category!.icon
          : (parentEntity?.icon ?? UNCATEGORIZED_META.icon),
        color: isSub
          ? tx.category!.color
          : (parentEntity?.color ?? UNCATEGORIZED_META.color),
        totalAmount: 0,
        percentage: 0,
        transactionCount: 0,
      };
      parentAcc.subMap.set(subKey, subEntry);
    }

    subEntry.totalAmount = roundMoney(subEntry.totalAmount + amount);
    subEntry.transactionCount += 1;
  }

  const items: CategoryBreakdownItem[] = Array.from(parentMap.values())
    .map((parentAcc) => {
      const subcategories = Array.from(parentAcc.subMap.values())
        .map((sub) => ({
          ...sub,
          percentage:
            parentAcc.totalAmount > 0
              ? Math.round((sub.totalAmount / parentAcc.totalAmount) * 1000) /
                10
              : 0,
        }))
        .sort((a, b) => b.totalAmount - a.totalAmount);

      return {
        categoryId: parentAcc.categoryId,
        name: parentAcc.name,
        icon: parentAcc.icon,
        color: parentAcc.color,
        totalAmount: parentAcc.totalAmount,
        percentage:
          grandTotal > 0
            ? Math.round((parentAcc.totalAmount / grandTotal) * 1000) / 10
            : 0,
        transactionCount: parentAcc.transactionCount,
        subcategories,
      };
    })
    .sort((a, b) => b.totalAmount - a.totalAmount);

  return { items, totalAmount: grandTotal };
}
