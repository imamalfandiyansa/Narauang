import { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Search, Tag, X } from 'lucide-react';
import {
  Button,
  CategoryIcon,
  Input,
  SPRING_MODAL,
} from '../../components/ui';
import type { Category, CategoryType } from '../../types';

export interface CategoryPickerFieldProps {
  label?: string;
  type: CategoryType;
  categories: Category[];
  value: string; // category_id atau '' untuk Tanpa Kategori
  onChange: (nextCategoryId: string) => void;
  disabled?: boolean;
}

export function CategoryPickerField({
  label = 'Kategori',
  type,
  categories,
  value,
  onChange,
  disabled = false,
}: CategoryPickerFieldProps) {
  const fieldId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
    }
  }, [isOpen]);

  // Capture-phase Escape agar menutup picker saja tanpa menutup modal transaksi induk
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

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const cat of categories) {
      map.set(cat.id, cat);
    }
    return map;
  }, [categories]);

  const selectedCategory = value ? (categoryMap.get(value) ?? null) : null;
  const selectedParent = selectedCategory?.parent_id
    ? (categoryMap.get(selectedCategory.parent_id) ?? null)
    : null;

  const groupedCategories = useMemo(() => {
    const parents = categories.filter(
      (c) => c.parent_id === null && c.type === type,
    );
    const childrenMap = new Map<string, Category[]>();
    for (const cat of categories) {
      if (cat.parent_id !== null && cat.type === type) {
        const list = childrenMap.get(cat.parent_id) ?? [];
        list.push(cat);
        childrenMap.set(cat.parent_id, list);
      }
    }
    return parents.map((parent) => ({
      parent,
      children: childrenMap.get(parent.id) ?? [],
    }));
  }, [categories, type]);

  const filteredGroups = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return groupedCategories;

    return groupedCategories
      .map(({ parent, children }) => {
        const parentMatches = parent.name.toLowerCase().includes(query);
        if (parentMatches) {
          return { parent, children };
        }
        const matchingChildren = children.filter((child) =>
          child.name.toLowerCase().includes(query),
        );
        if (matchingChildren.length > 0) {
          return { parent, children: matchingChildren };
        }
        return null;
      })
      .filter(
        (group): group is { parent: Category; children: Category[] } =>
          group !== null,
      );
  }, [groupedCategories, searchQuery]);

  const showUncategorized =
    !searchQuery.trim() ||
    'tanpa kategori'.includes(searchQuery.trim().toLowerCase());

  const handleSelect = (nextId: string) => {
    onChange(nextId);
    setIsOpen(false);
  };

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-sm font-medium text-secondary mb-1.5"
        >
          {label}
        </label>
      )}

      {/* Trigger Button */}
      <button
        id={fieldId}
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="w-full min-h-[46px] px-3 py-2 rounded-xl border-[length:var(--card-border-width)] border-border-subtle hover:border-border-strong bg-input-bg text-primary flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:bg-surface-elevated disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <span className="flex items-center gap-2.5 min-w-0 flex-1">
          <CategoryIcon
            iconName={selectedCategory?.icon ?? 'tag'}
            color={selectedCategory?.color ?? '#6B7B75'}
            size="sm"
          />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-primary truncate leading-snug">
              {selectedCategory ? selectedCategory.name : 'Tanpa Kategori'}
            </span>
            {selectedParent && (
              <span className="block text-[11px] font-medium text-muted truncate leading-tight">
                {selectedParent.name}
              </span>
            )}
          </span>
        </span>

        <ChevronDown
          className="h-4 w-4 text-muted shrink-0"
          aria-hidden="true"
        />
      </button>

      {/* Responsive Portal Overlay: Bottom Sheet di Mobile, Popover Card di Desktop */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                key="narauang-catpicker-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                role="dialog"
                aria-modal="true"
                aria-label="Pilih kategori transaksi"
                onClick={(event) => {
                  if (event.target === event.currentTarget) {
                    setIsOpen(false);
                  }
                }}
                className="fixed inset-0 z-[60] flex items-end md:items-center justify-center md:p-4 bg-overlay backdrop-blur-[2px]"
              >
                <motion.div
                  key="narauang-catpicker-sheet"
                  initial={{ opacity: 0, y: 28, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 22, scale: 0.97 }}
                  transition={SPRING_MODAL}
                  className="w-full md:max-w-md rounded-t-2xl md:rounded-2xl border-t-[length:var(--card-border-width)] border-x-[length:var(--card-border-width)] md:border-[length:var(--card-border-width)] border-border-strong bg-surface text-primary shadow-[var(--shadow-neo-hover)] max-h-[84dvh] md:max-h-[78dvh] flex flex-col overflow-hidden"
                >
                  {/* Drag Handle Mobile */}
                  <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
                    <span
                      className="w-10 h-1.5 rounded-full bg-border-subtle"
                      aria-hidden="true"
                    />
                  </div>

                  {/* Header + Pencarian Cepat */}
                  <div className="px-4 pt-3 pb-3 border-b border-border-subtle space-y-3 shrink-0">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-primary leading-snug">
                          Pilih Kategori{' '}
                          {type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                        </h3>
                        <p className="text-xs text-muted mt-0.5">
                          Ketuk kategori induk atau chip sub-kategori untuk
                          memilih cepat.
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        onClick={() => setIsOpen(false)}
                        aria-label="Tutup pemilih kategori"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>

                    <Input
                      placeholder="Cari kategori atau sub-kategori..."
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

                  {/* Daftar Kategori Berkelompok */}
                  <div className="overflow-y-auto flex-1 overscroll-contain p-4 pb-7 md:pb-4 space-y-3">
                    {showUncategorized && (
                      <button
                        type="button"
                        onClick={() => handleSelect('')}
                        className={[
                          'w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border transition-all cursor-pointer text-left',
                          value === ''
                            ? 'bg-accent-soft text-accent border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]'
                            : 'bg-surface-elevated/60 hover:bg-surface-elevated text-secondary border-border-subtle',
                        ].join(' ')}
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-lg bg-surface border border-border-subtle flex items-center justify-center text-muted shrink-0">
                            <Tag className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="text-sm font-semibold">
                            Tanpa Kategori
                          </span>
                        </span>
                        {value === '' && (
                          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    )}

                    {filteredGroups.length === 0 ? (
                      <div className="py-8 text-center">
                        <p className="text-sm font-semibold text-primary">
                          Kategori tidak ditemukan
                        </p>
                        <p className="text-xs text-muted mt-1">
                          Coba kata kunci lain atau pilih Tanpa Kategori.
                        </p>
                      </div>
                    ) : (
                      filteredGroups.map(({ parent, children }) => {
                        const isParentSelected = value === parent.id;
                        return (
                          <div
                            key={parent.id}
                            className="rounded-xl bg-surface-elevated/65 border border-border-subtle p-3 space-y-2.5"
                          >
                            {/* Baris Kategori Induk (1-tap pilih induk) */}
                            <button
                              type="button"
                              onClick={() => handleSelect(parent.id)}
                              className={[
                                'w-full flex items-center justify-between gap-2.5 p-2 -m-1 rounded-xl transition-all cursor-pointer text-left',
                                isParentSelected
                                  ? 'bg-accent-soft text-accent border border-accent'
                                  : 'hover:bg-surface text-primary border border-transparent',
                              ].join(' ')}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <CategoryIcon
                                  iconName={parent.icon}
                                  color={parent.color}
                                  size="sm"
                                />
                                <span className="text-sm font-bold truncate">
                                  {parent.name}
                                </span>
                              </span>

                              {isParentSelected ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-accent shrink-0">
                                  <Check className="h-3.5 w-3.5" />
                                  Dipilih
                                </span>
                              ) : (
                                <span className="text-[11px] font-medium text-muted shrink-0">
                                  Induk
                                </span>
                              )}
                            </button>

                            {/* Chip Sub-Kategori Ramah Jempol */}
                            {children.length > 0 && (
                              <div className="flex flex-wrap gap-2 pt-1">
                                {children.map((child) => {
                                  const isChildSelected = value === child.id;
                                  return (
                                    <button
                                      key={child.id}
                                      type="button"
                                      onClick={() => handleSelect(child.id)}
                                      className={[
                                        'inline-flex items-center gap-1.5 min-h-[34px] pl-2.5 pr-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer',
                                        isChildSelected
                                          ? 'bg-accent-soft text-accent border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]'
                                          : 'bg-surface text-primary border-border-subtle hover:border-border-strong',
                                      ].join(' ')}
                                    >
                                      <span
                                        className="w-2.5 h-2.5 rounded-full shrink-0"
                                        style={{ backgroundColor: child.color }}
                                        aria-hidden="true"
                                      />
                                      <span>{child.name}</span>
                                      {isChildSelected && (
                                        <Check
                                          className="h-3.5 w-3.5 shrink-0"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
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
