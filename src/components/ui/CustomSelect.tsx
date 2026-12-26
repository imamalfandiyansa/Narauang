import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { Button } from './Button';
import { CategoryIcon } from './CategoryIcon';
import { Input } from './Input';
import { SPRING_MODAL, SPRING_SNAPPY } from './MotionPrimitives';

export interface CustomSelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  /** Nama ikon dari CategoryIcon (lucide-react) */
  icon?: string;
  /** Warna hex untuk ikon atau indikator titik */
  color?: string;
  /** Ikon ReactNode kustom (diprioritaskan jika diisi) */
  customIcon?: ReactNode;
  disabled?: boolean;
}

export interface CustomSelectProps {
  label?: string;
  ariaLabel?: string;
  value: string;
  onChange: (nextValue: string) => void;
  options: CustomSelectOption[];
  placeholder?: string;
  sheetTitle?: string;
  searchPlaceholder?: string;
  /** Aktifkan kolom pencarian. Default otomatis aktif bila opsi >= 7 */
  searchable?: boolean;
  selectSize?: 'sm' | 'md';
  disabled?: boolean;
  error?: string;
  helperText?: string;
  containerClassName?: string;
  className?: string;
}

interface PopoverCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUpward: boolean;
}

function useIsDesktopViewport(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(min-width: 768px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const handler = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return isDesktop;
}

export function CustomSelect({
  label,
  ariaLabel,
  value,
  onChange,
  options,
  placeholder = 'Pilih opsi...',
  sheetTitle,
  searchPlaceholder = 'Cari pilihan...',
  searchable,
  selectSize = 'md',
  disabled = false,
  error,
  helperText,
  containerClassName = '',
  className = '',
}: CustomSelectProps) {
  const fieldId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const isDesktop = useIsDesktopViewport();

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const showSearch =
    searchable !== undefined ? searchable : options.length >= 7;

  const filteredOptions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return options;
    return options.filter((opt) => {
      const haystacks = [opt.label, opt.description ?? '', opt.badge ?? ''];
      return haystacks.some((item) => item.toLowerCase().includes(query));
    });
  }, [options, searchQuery]);

  // Reset pencarian saat membuka dropdown/sheet
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
    }
  }, [isOpen]);

  // Hitung koordinat popover anchored di desktop (auto-flip jika dekat bawah layar)
  useLayoutEffect(() => {
    if (!isOpen || !isDesktop) {
      setCoords(null);
      return;
    }

    const updatePosition = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;

      const rect = trigger.getBoundingClientRect();
      const viewportW = window.innerWidth;
      const viewportH = window.innerHeight;
      const margin = 12;
      const gap = 6;

      const width = Math.min(Math.max(rect.width, 230), viewportW - margin * 2);
      const left = Math.min(
        Math.max(rect.left, margin),
        viewportW - width - margin,
      );

      const spaceBelow = viewportH - rect.bottom - margin - gap;
      const spaceAbove = rect.top - margin - gap;
      const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
      const availableSpace = openUpward ? spaceAbove : spaceBelow;
      const maxHeight = Math.max(160, Math.min(340, availableSpace));
      const top = openUpward
        ? Math.max(margin, rect.top - gap)
        : Math.min(viewportH - margin, rect.bottom + gap);

      setCoords({ top, left, width, maxHeight, openUpward });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, isDesktop]);

  // Capture-phase Escape agar menutup dropdown saja tanpa menutup modal induk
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

  // Tutup saat klik di luar popover pada desktop
  useEffect(() => {
    if (!isOpen || !isDesktop) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      setIsOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [isOpen, isDesktop]);

  const handleSelect = (option: CustomSelectOption) => {
    if (option.disabled) return;
    onChange(option.value);
    setIsOpen(false);
  };

  const renderLeadingVisual = (
    opt: CustomSelectOption,
    compactTrigger = false,
  ) => {
    if (opt.customIcon) {
      return (
        <span className="shrink-0 flex items-center justify-center">
          {opt.customIcon}
        </span>
      );
    }

    if (opt.icon) {
      return (
        <CategoryIcon
          iconName={opt.icon}
          color={opt.color ?? '#0E7C52'}
          size="sm"
          className={compactTrigger ? 'w-6 h-6 rounded-md' : ''}
        />
      );
    }

    if (opt.color) {
      return (
        <span
          aria-hidden="true"
          className="w-2.5 h-2.5 rounded-full shrink-0 border border-border-strong/20"
          style={{ backgroundColor: opt.color }}
        />
      );
    }

    return null;
  };

  const heightClass =
    selectSize === 'sm' ? 'min-h-[38px] py-1.5 text-xs' : 'min-h-[44px] py-2 text-sm';

  const resolvedTitle = sheetTitle ?? label ?? ariaLabel ?? 'Pilih Opsi';

  const optionListContent = (
    <div className="space-y-1">
      {filteredOptions.length === 0 ? (
        <div className="py-7 text-center px-3">
          <p className="text-sm font-semibold text-primary">
            Pilihan tidak ditemukan
          </p>
          <p className="text-xs text-muted mt-0.5">
            Coba kata kunci pencarian lain.
          </p>
        </div>
      ) : (
        filteredOptions.map((opt) => {
          const isSelected = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              disabled={opt.disabled}
              onClick={() => handleSelect(opt)}
              className={[
                'w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all',
                opt.disabled
                  ? 'opacity-45 cursor-not-allowed text-muted'
                  : 'cursor-pointer',
                isSelected
                  ? 'bg-accent-soft text-accent border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]'
                  : !opt.disabled
                    ? 'hover:bg-surface-elevated text-primary border border-transparent'
                    : 'border border-transparent',
              ].join(' ')}
            >
              <span className="flex items-center gap-2.5 min-w-0 flex-1">
                {renderLeadingVisual(opt, false)}
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className="text-sm font-semibold truncate">
                      {opt.label}
                    </span>
                    {opt.badge && (
                      <span className="shrink-0 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-surface-elevated text-secondary border border-border-subtle">
                        {opt.badge}
                      </span>
                    )}
                  </span>
                  {opt.description && (
                    <span className="block text-xs text-muted font-numeric truncate mt-0.5">
                      {opt.description}
                    </span>
                  )}
                </span>
              </span>

              {isSelected && (
                <Check className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
              )}
            </button>
          );
        })
      )}
    </div>
  );

  return (
    <div className={['w-full', containerClassName].filter(Boolean).join(' ')}>
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-sm font-medium text-secondary mb-1.5"
        >
          {label}
        </label>
      )}

      <button
        ref={triggerRef}
        id={fieldId}
        type="button"
        disabled={disabled}
        aria-label={!label ? ariaLabel : undefined}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-invalid={Boolean(error)}
        onClick={() => setIsOpen((prev) => !prev)}
        className={[
          'w-full px-3 rounded-xl border-[length:var(--card-border-width)] bg-input-bg flex items-center justify-between gap-2 text-left transition-all cursor-pointer outline-none',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          'disabled:bg-surface-elevated disabled:opacity-60 disabled:cursor-not-allowed',
          heightClass,
          error
            ? 'border-expense text-expense'
            : isOpen
              ? 'border-border-strong shadow-[var(--shadow-neo)] text-primary'
              : 'border-border-subtle hover:border-border-strong text-primary',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <span className="flex items-center gap-2 min-w-0 flex-1">
          {selectedOption ? (
            <>
              {renderLeadingVisual(selectedOption, true)}
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 min-w-0">
                  <span className="font-semibold text-primary truncate leading-snug">
                    {selectedOption.label}
                  </span>
                  {selectedOption.badge && (
                    <span className="shrink-0 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-surface-elevated text-secondary border border-border-subtle">
                      {selectedOption.badge}
                    </span>
                  )}
                </span>
                {selectSize === 'md' && selectedOption.description && (
                  <span className="block text-[11px] text-muted font-numeric truncate leading-tight mt-0.5">
                    {selectedOption.description}
                  </span>
                )}
              </span>
            </>
          ) : (
            <span className="text-muted truncate">{placeholder}</span>
          )}
        </span>

        <ChevronDown
          className={[
            'h-4 w-4 text-muted shrink-0 transition-transform duration-150',
            isOpen ? 'rotate-180 text-primary' : '',
          ].join(' ')}
          aria-hidden="true"
        />
      </button>

      {error ? (
        <p className="text-xs font-medium text-expense mt-1">{error}</p>
      ) : (
        helperText && (
          <p className="text-xs font-medium text-muted mt-1">{helperText}</p>
        )
      )}

      {/* Portal Overlay: Bottom Sheet di Mobile | Anchored Dropdown Popover di Desktop */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isOpen &&
              (isDesktop ? (
                coords && (
                  <motion.div
                    key="narauang-customselect-desktop"
                    ref={popoverRef}
                    role="listbox"
                    aria-label={resolvedTitle}
                    initial={{
                      opacity: 0,
                      y: coords.openUpward ? 6 : -6,
                      scale: 0.98,
                    }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{
                      opacity: 0,
                      y: coords.openUpward ? 4 : -4,
                      scale: 0.98,
                    }}
                    transition={SPRING_SNAPPY}
                    style={{
                      position: 'fixed',
                      top: coords.top,
                      left: coords.left,
                      width: coords.width,
                      transform: coords.openUpward
                        ? 'translateY(-100%)'
                        : undefined,
                    }}
                    className="z-[65] rounded-2xl border-[length:var(--card-border-width)] border-border-strong bg-surface text-primary shadow-[var(--shadow-neo-hover)] overflow-hidden flex flex-col"
                  >
                    {showSearch && (
                      <div className="p-2.5 border-b border-border-subtle shrink-0">
                        <Input
                          placeholder={searchPlaceholder}
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          leftAddon={<Search className="h-4 w-4" />}
                          rightAddon={
                            searchQuery ? (
                              <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                aria-label="Hapus pencarian"
                                className="text-muted hover:text-primary cursor-pointer p-0.5"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            ) : undefined
                          }
                        />
                      </div>
                    )}

                    <div
                      className="overflow-y-auto overscroll-contain p-2"
                      style={{ maxHeight: coords.maxHeight }}
                    >
                      {optionListContent}
                    </div>
                  </motion.div>
                )
              ) : (
                <motion.div
                  key="narauang-customselect-mobile-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  role="dialog"
                  aria-modal="true"
                  aria-label={resolvedTitle}
                  onClick={(event) => {
                    if (event.target === event.currentTarget) {
                      setIsOpen(false);
                    }
                  }}
                  className="fixed inset-0 z-[65] flex items-end justify-center bg-overlay backdrop-blur-[2px]"
                >
                  <motion.div
                    key="narauang-customselect-mobile-sheet"
                    initial={{ opacity: 0, y: 28 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 24 }}
                    transition={SPRING_MODAL}
                    className="w-full rounded-t-2xl border-t-[length:var(--card-border-width)] border-x-[length:var(--card-border-width)] border-border-strong bg-surface text-primary shadow-[var(--shadow-neo-hover)] max-h-[82dvh] flex flex-col overflow-hidden"
                  >
                    {/* Drag Handle */}
                    <div className="pt-3 pb-1 flex justify-center shrink-0">
                      <span
                        className="w-10 h-1.5 rounded-full bg-border-subtle"
                        aria-hidden="true"
                      />
                    </div>

                    {/* Header */}
                    <div className="px-4 pt-2 pb-3 border-b border-border-subtle space-y-2.5 shrink-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-primary leading-snug truncate">
                          {resolvedTitle}
                        </h3>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 shrink-0"
                          onClick={() => setIsOpen(false)}
                          aria-label="Tutup pilihan"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>

                      {showSearch && (
                        <Input
                          placeholder={searchPlaceholder}
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          leftAddon={<Search className="h-4 w-4" />}
                          rightAddon={
                            searchQuery ? (
                              <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                aria-label="Hapus pencarian"
                                className="text-muted hover:text-primary cursor-pointer p-0.5"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            ) : undefined
                          }
                        />
                      )}
                    </div>

                    {/* Daftar Opsi */}
                    <div
                      role="listbox"
                      aria-label={resolvedTitle}
                      className="overflow-y-auto flex-1 overscroll-contain p-3 pb-7"
                    >
                      {optionListContent}
                    </div>
                  </motion.div>
                </motion.div>
              ))}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
