import { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import {
  addDays,
  addMonths,
  formatDisplayDate,
  formatMonthYear,
  formatShortDate,
  getCalendarMonthGrid,
  getTodayDateString,
  WEEKDAY_LABELS_ID,
} from '../../lib/date';
import { Button } from './Button';
import { SPRING_MODAL } from './MotionPrimitives';

export interface DatePickerFieldProps {
  label?: string;
  ariaLabel?: string;
  value: string; // 'YYYY-MM-DD' atau '' (belum dipilih)
  onChange: (nextDate: string) => void;
  placeholder?: string;
  allowClear?: boolean;
  compact?: boolean;
  showShortcuts?: boolean;
  disabled?: boolean;
  error?: string;
  containerClassName?: string;
}

export function DatePickerField({
  label = 'Tanggal',
  ariaLabel,
  value,
  onChange,
  placeholder = 'Pilih tanggal',
  allowClear = false,
  compact = false,
  showShortcuts = true,
  disabled = false,
  error,
  containerClassName = '',
}: DatePickerFieldProps) {
  const fieldId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [viewDate, setViewDate] = useState(value || getTodayDateString());

  const today = getTodayDateString();
  const yesterday = useMemo(() => addDays(today, -1), [today]);

  useEffect(() => {
    if (isOpen) {
      setViewDate(value || getTodayDateString());
    }
  }, [isOpen, value]);

  // Capture-phase Escape agar menutup kalender saja tanpa menutup modal induk
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopImmediatePropagation();
        event.preventDefault();
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen]);

  const monthGrid = useMemo(() => getCalendarMonthGrid(viewDate), [viewDate]);

  const hasValue = Boolean(value);
  const isTodaySelected = value === today;
  const isYesterdaySelected = value === yesterday;

  const formattedTriggerText = hasValue
    ? compact
      ? `${formatShortDate(value)} ${value.slice(0, 4)}`
      : formatDisplayDate(value)
    : placeholder;

  const handleSelectDate = (dateStr: string) => {
    onChange(dateStr);
    setIsOpen(false);
  };

  return (
    <div className={['w-full', containerClassName].filter(Boolean).join(' ')}>
      {/* Label + Pintasan 1-Tap Hari Ini & Kemarin */}
      {(label || showShortcuts) && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          {label && (
            <label
              htmlFor={fieldId}
              className="text-sm font-medium text-secondary"
            >
              {label}
            </label>
          )}

          {showShortcuts && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange(today)}
                className={[
                  'px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition-all cursor-pointer disabled:opacity-50',
                  isTodaySelected
                    ? 'bg-accent-soft text-accent border-accent'
                    : 'bg-surface-elevated text-secondary border-border-subtle hover:border-border-strong hover:text-primary',
                ].join(' ')}
              >
                Hari ini
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange(yesterday)}
                className={[
                  'px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition-all cursor-pointer disabled:opacity-50',
                  isYesterdaySelected
                    ? 'bg-accent-soft text-accent border-accent'
                    : 'bg-surface-elevated text-secondary border-border-subtle hover:border-border-strong hover:text-primary',
                ].join(' ')}
              >
                Kemarin
              </button>
            </div>
          )}
        </div>
      )}

      {/* Trigger Button bertema Narauang */}
      <div className="relative flex items-center">
        <button
          id={fieldId}
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen(true)}
          aria-label={!label ? (ariaLabel ?? placeholder) : undefined}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          className={[
            'w-full rounded-xl border-[length:var(--card-border-width)] bg-input-bg flex items-center justify-between gap-2 text-left transition-all cursor-pointer',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
            'disabled:bg-surface-elevated disabled:opacity-60 disabled:cursor-not-allowed',
            compact ? 'h-11 px-3' : 'h-11 px-3.5',
            allowClear && hasValue ? 'pr-9' : '',
            error
              ? 'border-expense text-expense'
              : 'border-border-subtle hover:border-border-strong text-primary',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <span className="flex items-center gap-2 min-w-0">
            <CalendarDays
              className="h-4 w-4 text-accent shrink-0"
              aria-hidden="true"
            />
            <span
              className={[
                'font-numeric truncate',
                compact ? 'text-xs' : 'text-sm',
                hasValue ? 'font-semibold text-primary' : 'font-medium text-muted',
              ].join(' ')}
            >
              {formattedTriggerText}
            </span>
            {!compact && isTodaySelected && (
              <span className="text-[11px] font-medium text-accent shrink-0">
                · Hari ini
              </span>
            )}
            {!compact && isYesterdaySelected && (
              <span className="text-[11px] font-medium text-muted shrink-0">
                · Kemarin
              </span>
            )}
          </span>

          {!(allowClear && hasValue) && (
            <ChevronDown
              className="h-4 w-4 text-muted shrink-0"
              aria-hidden="true"
            />
          )}
        </button>

        {allowClear && hasValue && !disabled && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label={`Hapus ${ariaLabel ?? label ?? 'tanggal'}`}
            title="Hapus tanggal"
            className="absolute right-2 w-6 h-6 rounded-full flex items-center justify-center text-muted hover:text-primary hover:bg-surface-elevated transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {error && <p className="text-xs font-medium text-expense mt-1">{error}</p>}

      {/* Custom Mini Calendar Overlay (Bottom Sheet Mobile / Popover Card Desktop) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                key="narauang-datepicker-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                role="dialog"
                aria-modal="true"
                aria-label="Pilih tanggal transaksi"
                onClick={(event) => {
                  if (event.target === event.currentTarget) {
                    setIsOpen(false);
                  }
                }}
                className="fixed inset-0 z-[60] flex items-end md:items-center justify-center md:p-4 bg-overlay backdrop-blur-[2px]"
              >
                <motion.div
                  key="narauang-datepicker-sheet"
                  initial={{ opacity: 0, y: 24, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 20, scale: 0.97 }}
                  transition={SPRING_MODAL}
                  className="w-full md:max-w-sm rounded-t-2xl md:rounded-2xl border-t-[length:var(--card-border-width)] border-x-[length:var(--card-border-width)] md:border-[length:var(--card-border-width)] border-border-strong bg-surface text-primary shadow-[var(--shadow-neo-hover)] overflow-hidden"
                >
                  {/* Drag Handle Mobile */}
                  <div className="md:hidden pt-3 pb-1 flex justify-center bg-calendar-header">
                    <span
                      className="w-10 h-1.5 rounded-full bg-border-subtle"
                      aria-hidden="true"
                    />
                  </div>

                  {/* Header Navigasi Bulan */}
                  <div className="bg-calendar-header border-b border-border-subtle px-4 py-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Button
                        variant="secondary"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        onClick={() => setViewDate(addMonths(viewDate, -1))}
                        aria-label="Bulan sebelumnya"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>

                      <span className="text-sm font-bold text-primary capitalize px-1.5 truncate font-numeric">
                        {formatMonthYear(viewDate)}
                      </span>

                      <Button
                        variant="secondary"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        onClick={() => setViewDate(addMonths(viewDate, 1))}
                        aria-label="Bulan berikutnya"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={() => setIsOpen(false)}
                      aria-label="Tutup pemilih tanggal"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Grid Mini Kalender */}
                  <div className="p-4 pb-6 md:pb-4 space-y-3">
                    <div className="grid grid-cols-7 gap-1">
                      {WEEKDAY_LABELS_ID.map((dayLabel) => (
                        <div
                          key={dayLabel}
                          className="text-center text-[11px] font-semibold uppercase tracking-wider text-muted py-1"
                        >
                          {dayLabel}
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1">
                      {monthGrid.map((cell) => {
                        const isSelected = cell.date === value;
                        const isToday = cell.date === today;

                        return (
                          <button
                            key={cell.date}
                            type="button"
                            onClick={() => handleSelectDate(cell.date)}
                            aria-pressed={isSelected}
                            aria-label={`Pilih tanggal ${cell.date}`}
                            className={[
                              'h-10 rounded-xl text-sm font-numeric flex items-center justify-center transition-all cursor-pointer',
                              !cell.isCurrentMonth ? 'opacity-35' : '',
                              isSelected
                                ? 'bg-accent text-on-accent font-bold border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]'
                                : isToday
                                  ? 'bg-accent-soft text-accent font-bold border border-accent'
                                  : 'text-primary hover:bg-surface-elevated font-medium border border-transparent',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                          >
                            {cell.dayNumber}
                          </button>
                        );
                      })}
                    </div>

                    {/* Footer Pintasan Cepat */}
                    <div className="pt-2.5 border-t border-border-subtle flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleSelectDate(today)}
                        >
                          Hari ini
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSelectDate(yesterday)}
                        >
                          Kemarin
                        </Button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {allowClear && hasValue && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSelectDate('')}
                          >
                            Hapus
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setIsOpen(false)}
                        >
                          Tutup
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
