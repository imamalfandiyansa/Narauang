import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CornerDownRight,
  Layers,
  Pencil,
  Plus,
  Tags as TagsIcon,
  Trash2,
} from 'lucide-react';
import { useToast } from '../../app/ToastProvider';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardTitle,
  CategoryIcon,
  Modal,
  SPRING_SNAPPY,
} from '../../components/ui';
import { emitDataChanged } from '../../lib/dataEvents';
import { getPageCache, setPageCache } from '../../lib/pageCache';
import { useRepository } from '../../repositories/RepositoryContext';
import type { Category, CategoryType, CategoryWithChildren } from '../../types';
import { useAuth } from '../auth/AuthContext';
import {
  CategoryFormModal,
  type CategoryFormSubmitPayload,
} from './CategoryFormModal';
import { SubcategoryBreakdown } from './SubcategoryBreakdown';

interface DeleteTarget {
  category: Category;
  childrenCount: number;
}

export function CategoriesPage() {
  const repository = useRepository();
  const { user } = useAuth();
  const { showToast } = useToast();

  const cacheScope = `${repository.mode}:${user?.id ?? 'anon'}`;
  const initialCached = getPageCache<Category[]>(cacheScope, 'categories');

  const [categories, setCategories] = useState<Category[]>(
    () => initialCached ?? [],
  );
  const [isLoading, setIsLoading] = useState(!initialCached);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<'manage' | 'breakdown'>(
    'manage',
  );
  const [activeTab, setActiveTab] = useState<CategoryType>('expense');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [defaultParentId, setDefaultParentId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const hasLoadedOnceRef = useRef(Boolean(initialCached));

  const loadCategories = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!options?.silent && !hasLoadedOnceRef.current) {
        setIsLoading(true);
      }
      setErrorMessage(null);
      try {
        const data = await repository.categories.getAll();
        setCategories(data);
        hasLoadedOnceRef.current = true;
        setPageCache<Category[]>(cacheScope, 'categories', data);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Gagal memuat daftar kategori.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [repository, cacheScope],
  );

  useEffect(() => {
    void loadCategories({ silent: hasLoadedOnceRef.current });
  }, [loadCategories]);

  const parentCategories = useMemo(
    () => categories.filter((c) => c.parent_id === null),
    [categories],
  );

  const groupedByType = useMemo(() => {
    const buildTree = (targetType: CategoryType): CategoryWithChildren[] => {
      const parents = categories.filter(
        (c) => c.parent_id === null && c.type === targetType,
      );
      const childrenByParent = new Map<string, Category[]>();

      for (const cat of categories) {
        if (cat.parent_id !== null && cat.type === targetType) {
          const list = childrenByParent.get(cat.parent_id) ?? [];
          list.push(cat);
          childrenByParent.set(cat.parent_id, list);
        }
      }

      return parents.map((parent) => ({
        ...parent,
        parent_id: null,
        children: childrenByParent.get(parent.id) ?? [],
      }));
    };

    return {
      expense: buildTree('expense'),
      income: buildTree('income'),
    };
  }, [categories]);

  const visibleParents = groupedByType[activeTab];

  const counts = useMemo(
    () => ({
      expense: categories.filter((c) => c.type === 'expense').length,
      income: categories.filter((c) => c.type === 'income').length,
    }),
    [categories],
  );

  const handleOpenCreateParent = () => {
    setEditingCategory(null);
    setDefaultParentId(null);
    setIsFormOpen(true);
  };

  const handleOpenCreateSub = (parent: Category) => {
    setEditingCategory(null);
    setActiveTab(parent.type);
    setDefaultParentId(parent.id);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (category: Category) => {
    setEditingCategory(category);
    setDefaultParentId(category.parent_id);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (payload: CategoryFormSubmitPayload) => {
    setStatusMessage(null);
    if (payload.mode === 'create') {
      await repository.categories.create(payload.dto);
      setActiveTab(payload.dto.type);
      showToast({
        title: payload.dto.parent_id
          ? 'Sub-kategori ditambahkan'
          : 'Kategori induk ditambahkan',
        description: `"${payload.dto.name}" siap dipakai pada transaksi.`,
        variant: 'success',
      });
    } else {
      await repository.categories.update(payload.id, payload.dto);
      showToast({
        title: 'Kategori diperbarui',
        description: 'Perubahan kategori berhasil disimpan.',
        variant: 'success',
      });
    }
    emitDataChanged('categories');
    await loadCategories();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const targetName = deleteTarget.category.name;
      await repository.categories.delete(deleteTarget.category.id);
      setDeleteTarget(null);
      showToast({
        title: 'Kategori dihapus',
        description: `"${targetName}" berhasil dihapus. Transaksi lama tetap aman.`,
        variant: 'info',
      });
      emitDataChanged('categories');
      await loadCategories();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menghapus kategori.',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Halaman */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
            Kategori
          </h1>
          <p className="text-xs sm:text-sm text-secondary mt-0.5">
            Atur kategori induk dan sub-kategori (2 tingkat) lengkap dengan ikon
            &amp; warna khusus milikmu.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={handleOpenCreateParent}
        >
          Tambah Kategori
        </Button>
      </div>

      {/* Mode Switcher: Kelola Kategori vs Rincian Sub-Kategori (Sliding Pills) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Mode halaman kategori"
          className="inline-flex items-center p-1 rounded-full bg-surface-elevated border border-border-subtle"
        >
          <button
            role="tab"
            type="button"
            aria-selected={activeView === 'manage'}
            onClick={() => setActiveView('manage')}
            className={[
              'relative px-4 py-1.5 rounded-full text-xs sm:text-sm transition-colors inline-flex items-center gap-1.5 cursor-pointer',
              activeView === 'manage'
                ? 'text-primary font-semibold'
                : 'text-secondary hover:text-primary font-medium',
            ].join(' ')}
          >
            {activeView === 'manage' && (
              <motion.span
                layoutId="categories-view-pill"
                transition={SPRING_SNAPPY}
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-surface border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]"
              />
            )}
            <TagsIcon
              className="relative z-10 h-3.5 w-3.5"
              aria-hidden="true"
            />
            <span className="relative z-10">Kelola Kategori</span>
          </button>

          <button
            role="tab"
            type="button"
            aria-selected={activeView === 'breakdown'}
            onClick={() => setActiveView('breakdown')}
            className={[
              'relative px-4 py-1.5 rounded-full text-xs sm:text-sm transition-colors inline-flex items-center gap-1.5 cursor-pointer',
              activeView === 'breakdown'
                ? 'text-primary font-semibold'
                : 'text-secondary hover:text-primary font-medium',
            ].join(' ')}
          >
            {activeView === 'breakdown' && (
              <motion.span
                layoutId="categories-view-pill"
                transition={SPRING_SNAPPY}
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-surface border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]"
              />
            )}
            <Layers className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
            <span className="relative z-10">Rincian Sub-Kategori</span>
          </button>
        </div>

        {/* Segmented Pill Tabs: Pengeluaran vs Pemasukan (Sliding Pill) */}
        <div
          role="tablist"
          aria-label="Filter tipe kategori"
          className="inline-flex items-center p-1 rounded-full bg-surface-elevated border border-border-subtle"
        >
          {(
            [
              { value: 'expense', label: 'Pengeluaran', count: counts.expense },
              { value: 'income', label: 'Pemasukan', count: counts.income },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.value)}
                className={[
                  'relative px-3.5 py-1.5 rounded-full text-xs sm:text-sm transition-colors inline-flex items-center gap-2 cursor-pointer',
                  active
                    ? 'text-primary font-semibold'
                    : 'text-secondary hover:text-primary font-medium',
                ].join(' ')}
              >
                {active && (
                  <motion.span
                    layoutId="categories-type-pill"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-surface border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
                {activeView === 'manage' && (
                  <span className="relative z-10 text-[11px] font-numeric px-1.5 py-0.5 rounded-full bg-surface-elevated text-secondary">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {activeView === 'breakdown' ? (
        <SubcategoryBreakdown targetType={activeTab} />
      ) : (
        <>

      {/* Notifikasi Error / Status */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl bg-expense-soft border border-expense/40 px-4 py-3 text-xs sm:text-sm font-medium text-expense flex items-center justify-between gap-3"
        >
          <span>{errorMessage}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void loadCategories()}
          >
            Muat Ulang
          </Button>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl bg-accent-soft border border-accent/35 px-4 py-2.5 text-xs sm:text-sm font-medium text-primary flex items-center justify-between gap-3"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-semibold text-accent hover:underline cursor-pointer shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Daftar Kategori 2 Tingkat */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-44 rounded-2xl bg-surface-elevated animate-pulse"
            />
          ))}
        </div>
      ) : visibleParents.length === 0 ? (
        <Card variant="subtle" className="py-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-surface-elevated border border-border-subtle flex items-center justify-center text-muted mx-auto mb-3">
            <TagsIcon className="h-7 w-7" aria-hidden="true" />
          </div>
          <h3 className="text-base font-bold text-primary">
            Belum ada kategori{' '}
            {activeTab === 'expense' ? 'pengeluaran' : 'pemasukan'}
          </h3>
          <p className="text-sm text-secondary mt-1 max-w-sm mx-auto">
            Buat kategori induk pertamamu agar pencatatan transaksi dan analitik
            lebih terstruktur.
          </p>
          <div className="mt-4">
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={handleOpenCreateParent}
            >
              Tambah Kategori
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visibleParents.map((parent) => (
            <Card key={parent.id} variant="default" className="flex flex-col">
              {/* Baris Kategori Induk */}
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <CategoryIcon
                    iconName={parent.icon}
                    color={parent.color}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CardTitle className="truncate">{parent.name}</CardTitle>
                      {parent.is_default && (
                        <Badge
                          variant="neutral"
                          className="text-[10px] px-2 py-0"
                        >
                          Bawaan
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="font-numeric mt-0.5">
                      {parent.children.length} sub-kategori
                    </CardDescription>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                    onClick={() => handleOpenCreateSub(parent)}
                    title={`Tambah sub-kategori di bawah ${parent.name}`}
                  >
                    Sub
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleOpenEdit(parent)}
                    aria-label={`Edit kategori ${parent.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setDeleteTarget({
                        category: parent,
                        childrenCount: parent.children.length,
                      })
                    }
                    aria-label={`Hapus kategori ${parent.name}`}
                    className="text-expense hover:bg-expense-soft hover:text-expense"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Daftar Sub-Kategori */}
              <div className="mt-3.5 pt-3 border-t border-border-subtle flex-1">
                {parent.children.length === 0 ? (
                  <div className="flex items-center justify-between gap-2 text-xs text-muted py-1">
                    <span>Belum ada sub-kategori</span>
                    <button
                      type="button"
                      onClick={() => handleOpenCreateSub(parent)}
                      className="font-semibold text-accent hover:underline cursor-pointer"
                    >
                      + Tambah sub-kategori
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {parent.children.map((child) => (
                      <div
                        key={child.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-surface-elevated border border-border-subtle"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CornerDownRight
                            className="h-3.5 w-3.5 text-muted shrink-0"
                            aria-hidden="true"
                          />
                          <CategoryIcon
                            iconName={child.icon}
                            color={child.color}
                            size="sm"
                          />
                          <span className="text-sm font-medium text-primary truncate">
                            {child.name}
                          </span>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleOpenEdit(child)}
                            aria-label={`Edit sub-kategori ${child.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-expense hover:bg-expense-soft hover:text-expense"
                            onClick={() =>
                              setDeleteTarget({
                                category: child,
                                childrenCount: 0,
                              })
                            }
                            aria-label={`Hapus sub-kategori ${child.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
        </>
      )}

      {/* Modal Tambah / Edit Kategori */}
      <CategoryFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        category={editingCategory}
        defaultType={activeTab}
        defaultParentId={defaultParentId}
        parentCategories={parentCategories}
        onSubmit={handleFormSubmit}
      />

      {/* Modal Konfirmasi Hapus Kategori */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
        title="Hapus Kategori?"
        description={
          deleteTarget
            ? `${deleteTarget.category.name} (${
                deleteTarget.category.parent_id
                  ? 'Sub-Kategori'
                  : 'Kategori Induk'
              })`
            : undefined
        }
        size="sm"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <div className="rounded-xl bg-expense-soft border border-expense/40 p-3.5 flex items-start gap-2.5">
              <AlertTriangle
                className="h-4 w-4 text-expense shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="text-xs leading-relaxed text-secondary space-y-1">
                {deleteTarget.childrenCount > 0 ? (
                  <p>
                    Menghapus kategori induk ini akan ikut menghapus{' '}
                    <span className="font-bold text-expense font-numeric">
                      {deleteTarget.childrenCount} sub-kategori
                    </span>{' '}
                    di dalamnya.
                  </p>
                ) : (
                  <p>
                    Kategori{' '}
                    <span className="font-semibold text-primary">
                      {deleteTarget.category.name}
                    </span>{' '}
                    akan dihapus secara permanen.
                  </p>
                )}
                <p>
                  Transaksi yang sudah tercatat tetap aman dan tidak ikut
                  terhapus (akan menjadi tanpa kategori).
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
              >
                Batal
              </Button>
              <Button
                variant="danger"
                isLoading={isDeleting}
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={() => void handleConfirmDelete()}
              >
                Hapus Kategori
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
