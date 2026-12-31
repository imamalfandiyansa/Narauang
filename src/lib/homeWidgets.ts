import {
  DEFAULT_HOME_WIDGETS,
  type HomeWidgetConfig,
  type HomeWidgetId,
} from '../types';

const VALID_WIDGET_IDS = new Set<HomeWidgetId>(
  DEFAULT_HOME_WIDGETS.map((w) => w.id),
);

/**
 * Bobot estimasi tinggi alami tiap widget Home untuk menyeimbangkan
 * 2 kolom Masonry di Desktop (>= 1024px) tanpa memaksa kartu melar.
 */
export const HOME_WIDGET_HEIGHT_WEIGHTS: Record<HomeWidgetId, number> = {
  cashflow_calendar: 3.2,
  income_expense_chart: 2.2,
  recent_transactions: 2.2,
  upcoming_bills: 2.0,
  category_donut: 1.8,
  balance_summary: 1.3,
  wallet_cards: 1.3,
  gamification_streak: 1.2,
};

export interface MasonryColumnsResult {
  leftCol: HomeWidgetConfig[];
  rightCol: HomeWidgetConfig[];
  leftWeight: number;
  rightWeight: number;
}

/**
 * Membagi widget aktif ke dalam 2 kolom independen (leftCol & rightCol)
 * berdasarkan bobot estimasi tinggi secara berurutan mengikuti pilihan pengguna.
 * Setiap widget masuk ke kolom dengan total bobot lebih kecil (jika sama -> leftCol).
 */
export function distributeWidgetsToMasonryColumns(
  visibleWidgets: HomeWidgetConfig[],
): MasonryColumnsResult {
  const leftCol: HomeWidgetConfig[] = [];
  const rightCol: HomeWidgetConfig[] = [];
  let leftWeight = 0;
  let rightWeight = 0;

  for (const widget of visibleWidgets) {
    const weight = HOME_WIDGET_HEIGHT_WEIGHTS[widget.id] ?? 1.5;
    if (leftWeight <= rightWeight) {
      leftCol.push(widget);
      leftWeight = Math.round((leftWeight + weight) * 100) / 100;
    } else {
      rightCol.push(widget);
      rightWeight = Math.round((rightWeight + weight) * 100) / 100;
    }
  }

  return { leftCol, rightCol, leftWeight, rightWeight };
}

export interface NormalizeHomeWidgetsOptions {
  hasCustomizedHome?: boolean;
}

/**
 * Menormalisasi susunan widget Home dari Supabase maupun localStorage Mode Demo.
 * - Pengguna baru (belum pernah mengatur Home & masih memakai default 6-widget lama dari SQL trigger)
 *   otomatis diarahkan ke 4 widget inti yang lega dan ramah pemula.
 * - Pengguna lama yang sudah pernah mengatur Home (`hasCustomizedHome === true`)
 *   tetap dihormati 100% susunan & visibilitas pilihannya.
 */
export function normalizeHomeWidgets(
  rawWidgets?: HomeWidgetConfig[] | null,
  options?: NormalizeHomeWidgetsOptions,
): HomeWidgetConfig[] {
  if (!Array.isArray(rawWidgets) || rawWidgets.length === 0) {
    return DEFAULT_HOME_WIDGETS.map((w, idx) => ({ ...w, order: idx }));
  }

  const hasWalletCardsWidget = rawWidgets.some(
    (item) => item?.id === 'wallet_cards',
  );

  // Baris default lama dari SQL trigger (6 widget tanpa wallet_cards & belum pernah dikustomisasi)
  if (options?.hasCustomizedHome === false && !hasWalletCardsWidget) {
    return DEFAULT_HOME_WIDGETS.map((w, idx) => ({ ...w, order: idx }));
  }

  const seen = new Set<HomeWidgetId>();
  const existingOrdered: HomeWidgetConfig[] = rawWidgets
    .filter(
      (item): item is HomeWidgetConfig =>
        Boolean(item) &&
        VALID_WIDGET_IDS.has(item.id) &&
        !seen.has(item.id) &&
        (seen.add(item.id), true),
    )
    .map((item) => ({
      id: item.id,
      visible: Boolean(item.visible),
      order: Number.isFinite(Number(item.order)) ? Number(item.order) : 999,
    }))
    .sort((a, b) => a.order - b.order);

  // Sisipkan widget baru yang belum ada di data lama pada posisi default yang intuitif
  for (const def of DEFAULT_HOME_WIDGETS) {
    if (seen.has(def.id)) continue;

    if (def.id === 'wallet_cards') {
      const balanceIdx = existingOrdered.findIndex(
        (w) => w.id === 'balance_summary',
      );
      const insertAt = balanceIdx >= 0 ? balanceIdx + 1 : 0;
      existingOrdered.splice(insertAt, 0, { ...def });
    } else {
      existingOrdered.push({ ...def });
    }
    seen.add(def.id);
  }

  return existingOrdered.map((item, index) => ({
    ...item,
    order: index,
  }));
}
