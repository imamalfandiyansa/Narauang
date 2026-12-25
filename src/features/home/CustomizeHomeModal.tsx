import { useEffect, useState } from 'react';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, RotateCcw } from 'lucide-react';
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
    description:
      'Total saldo IDR & USD, estimasi gabungan, dan carousel kartu dompet.',
  },
  cashflow_calendar: {
    title: 'Kalender Arus Kas',
    description:
      'Arus kas 1 minggu di mobile (bisa diperluas) atau 1 bulan di desktop.',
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
      ? {
          id: def.id,
          visible: Boolean(saved.visible),
          order: Number(saved.order),
        }
      : { ...def };
  });

  return merged
    .sort((a, b) => a.order - b.order)
    .map((item, index) => ({ ...item, order: index }));
}

function SortableWidgetRow({
  widget,
  onToggleVisible,
}: {
  widget: HomeWidgetConfig;
  onToggleVisible: (id: HomeWidgetId, visible: boolean) => void;
}) {
  const meta = WIDGET_METADATA[widget.id];
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: widget.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={[
        'rounded-xl p-3 flex items-center justify-between gap-2.5 transition-colors select-none',
        isDragging
          ? 'bg-surface border-[1.5px] border-border-strong shadow-[var(--shadow-neo-hover)] relative z-20 opacity-95'
          : 'bg-surface-elevated border border-border-subtle',
      ].join(' ')}
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Seret untuk memindahkan ${meta.title}`}
          title="Seret untuk mengubah urutan"
          className="w-8 h-8 rounded-lg border border-border-subtle bg-surface text-muted hover:text-primary hover:border-border-strong flex items-center justify-center shrink-0 touch-none cursor-grab active:cursor-grabbing transition-colors"
        >
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-primary truncate">
            {meta.title}
          </p>
          <p className="text-xs text-muted line-clamp-1 mt-0.5">
            {meta.description}
          </p>
        </div>
      </div>

      <div className="pl-1 shrink-0">
        <Switch
          checked={widget.visible}
          onCheckedChange={(checked) => onToggleVisible(widget.id, checked)}
        />
      </div>
    </div>
  );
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

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 120, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    if (!isOpen) return;
    setDraft(normalizeHomeWidgets(widgets));
    setErrorMessage(null);
    setIsSaving(false);
  }, [isOpen, widgets]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setDraft((prev) => {
      const oldIndex = prev.findIndex((item) => item.id === active.id);
      const newIndex = prev.findIndex((item) => item.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return prev;

      return arrayMove(prev, oldIndex, newIndex).map((item, idx) => ({
        ...item,
        order: idx,
      }));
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
      description="Seret ikon pegangan di kiri untuk mengubah urutan, lalu atur visibilitas widget."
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

        <div className="flex items-center justify-between text-xs text-muted">
          <span className="font-numeric">
            {visibleCount} dari {draft.length} widget aktif
          </span>
          <span>Seret ⋮⋮ untuk mengurutkan</span>
        </div>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={draft.map((w) => w.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-2.5">
              {draft.map((widget) => (
                <SortableWidgetRow
                  key={widget.id}
                  widget={widget}
                  onToggleVisible={handleToggleVisible}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>
    </Modal>
  );
}
