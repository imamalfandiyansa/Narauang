import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, RotateCcw } from 'lucide-react';
import { Button, Modal, Switch } from '../../components/ui';
import {
  DEFAULT_HOME_WIDGETS,
  type HomeWidgetConfig,
  type HomeWidgetId,
} from '../../types';

export interface CustomizeHomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  widgets: HomeWidgetConfig[];
  onSave: (nextWidgets: HomeWidgetConfig[]) => Promise<void>;
}

const WIDGET_METADATA: Record<
  HomeWidgetId,
  { title: string; description: string }
> = {
  balance_summary: {
    title: 'Ringkasan Saldo & Dompet',
    description: 'Total saldo IDR & USD, estimasi gabungan, dan kartu mini dompet.',
  },
  cashflow_calendar: {
    title: 'Kalender Arus Kas',
    description: 'Arus kas 1 minggu di mobile (bisa diperluas) atau 1 bulan di desktop.',
  },
  income_expense_chart: {
    title: 'Grafik Pemasukan vs Pengeluaran',
    description: 'Perbandingan batang mingguan/bulanan dengan filter cepat.',
  },
  category_donut: {
    title: 'Donut Kategori Induk',
    description: 'Proporsi pengeluaran berdasarkan kategori induk.',
  },
  gamification_streak: {
    title: 'Streak, XP & No-Spend Day',
    description: 'Progres level harian dan tombol klaim No-Spend Day.',
  },
  recent_transactions: {
    title: 'Transaksi Terbaru',
    description: 'Daftar 5 transaksi terakhir secara ringkas.',
  },
};

export function normalizeHomeWidgets(
  rawWidgets?: HomeWidgetConfig[],
): HomeWidgetConfig[] {
  const existingMap = new Map<HomeWidgetId, HomeWidgetConfig>();
  for (const item of rawWidgets ?? []) {
    existingMap.set(item.id, item);
  }

  const merged: HomeWidgetConfig[] = DEFAULT_HOME_WIDGETS.map((def) => {
    const saved = existingMap.get(def.id);
    return saved
      ? { id: def.id, visible: Boolean(saved.visible), order: Number(saved.order) }
      : { ...def };
  });

  return merged
    .sort((a, b) => a.order - b.order)
    .map((item, index) => ({ ...item, order: index }));
}

export function CustomizeHomeModal({
  isOpen,
  onClose,
  widgets,
  onSave,
}: CustomizeHomeModalProps) {
  const [draft, setDraft] = useState<HomeWidgetConfig[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(normalizeHomeWidgets(widgets));
    setErrorMessage(null);
    setIsSaving(false);
  }, [isOpen, widgets]);

  const handleMove = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= draft.length) return;

    setDraft((prev) => {
      const next = prev.slice();
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next.map((item, idx) => ({ ...item, order: idx }));
    });
  };

  const handleToggleVisible = (id: HomeWidgetId, visible: boolean) => {
    setDraft((prev) =>
      prev.map((item) => (item.id === id ? { ...item, visible } : item)),
    );
  };

  const handleResetDefault = () => {
    setDraft(DEFAULT_HOME_WIDGETS.map((w) => ({ ...w })));
  };

  const handleSave = async () => {
    setIsSaving(true);
    setErrorMessage(null);
    try {
      const normalized = draft.map((item, idx) => ({
        ...item,
        order: idx,
      }));
      await onSave(normalized);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menyimpan susunan Home.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const visibleCount = draft.filter((w) => w.visible).length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isSaving) onClose();
      }}
      title="Atur Widget Home"
      description="Tampilkan/sembunyikan dan ubah urutan widget sesuai prioritasmu."
      size="md"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={isSaving}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={handleResetDefault}
          >
            Reset Bawaan
          </Button>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={isSaving}
              onClick={onClose}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={isSaving}
              onClick={() => void handleSave()}
            >
              Simpan Susunan
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-expense-soft border border-expense/40 px-3 py-2 text-xs font-medium text-expense"
          >
            {errorMessage}
          </div>
        )}

        <p className="text-xs text-muted font-numeric">
          {visibleCount} dari {draft.length} widget aktif
        </p>

        <div className="space-y-2.5">
          {draft.map((widget, index) => {
            const meta = WIDGET_METADATA[widget.id];
            const isFirst = index === 0;
            const isLast = index === draft.length - 1;

            return (
              <div
                key={widget.id}
                className="bg-surface-elevated border border-border-subtle rounded-xl p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-primary truncate">
                    {meta.title}
                  </p>
                  <p className="text-xs text-muted line-clamp-1 mt-0.5">
                    {meta.description}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isFirst}
                    onClick={() => handleMove(index, -1)}
                    aria-label={`Geser ${meta.title} ke atas`}
                    title="Geser ke atas"
                    className="w-8 h-8 rounded-lg border border-border-subtle bg-surface text-secondary hover:border-border-strong hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={isLast}
                    onClick={() => handleMove(index, 1)}
                    aria-label={`Geser ${meta.title} ke bawah`}
                    title="Geser ke bawah"
                    className="w-8 h-8 rounded-lg border border-border-subtle bg-surface text-secondary hover:border-border-strong hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>

                  <div className="pl-1">
                    <Switch
                      checked={widget.visible}
                      onCheckedChange={(checked) =>
                        handleToggleVisible(widget.id, checked)
                      }
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
