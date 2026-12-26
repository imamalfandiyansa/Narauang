import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, Search } from 'lucide-react';
import {
  AVAILABLE_CATEGORY_ICONS,
  Badge,
  Button,
  CategoryIcon,
  CustomSelect,
  Input,
  Modal,
  type CustomSelectOption,
} from '../../components/ui';
import type {
  Category,
  CategoryType,
  CreateCategoryDTO,
  UpdateCategoryDTO,
} from '../../types';

export type CategoryFormSubmitPayload =
  | { mode: 'create'; dto: CreateCategoryDTO }
  | { mode: 'edit'; id: string; dto: UpdateCategoryDTO };

export interface CategoryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: Category | null;
  defaultType: CategoryType;
  defaultParentId: string | null;
  parentCategories: Category[];
  onSubmit: (payload: CategoryFormSubmitPayload) => Promise<void>;
}

const CATEGORY_COLOR_PALETTE = [
  '#F97316',
  '#EF4444',
  '#EC4899',
  '#A855F7',
  '#6366F1',
  '#3B82F6',
  '#0EA5E9',
  '#14B8A6',
  '#10B981',
  '#22C55E',
  '#EAB308',
  '#64748B',
] as const;

export function CategoryFormModal({
  isOpen,
  onClose,
  category,
  defaultType,
  defaultParentId,
  parentCategories,
  onSubmit,
}: CategoryFormModalProps) {
  const isEditing = Boolean(category);

  const [name, setName] = useState('');
  const [type, setType] = useState<CategoryType>(defaultType);
  const [parentId, setParentId] = useState<string>('');
  const [icon, setIcon] = useState<string>('tag');
  const [color, setColor] = useState<string>('#F97316');
  const [iconQuery, setIconQuery] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (category) {
      setName(category.name);
      setType(category.type);
      setParentId(category.parent_id ?? '');
      setIcon(category.icon);
      setColor(category.color);
    } else {
      const selectedParent = defaultParentId
        ? parentCategories.find((p) => p.id === defaultParentId)
        : null;

      const resolvedType = selectedParent?.type ?? defaultType;
      setName('');
      setType(resolvedType);
      setParentId(selectedParent?.id ?? '');
      setIcon(selectedParent?.icon ?? (resolvedType === 'income' ? 'banknote' : 'tag'));
      setColor(
        selectedParent?.color ??
          (resolvedType === 'income' ? '#22C55E' : '#F97316'),
      );
    }

    setIconQuery('');
    setErrorMessage(null);
    setIsSubmitting(false);
  }, [isOpen, category, defaultType, defaultParentId, parentCategories]);

  const compatibleParents = useMemo(
    () =>
      parentCategories.filter(
        (cat) => cat.parent_id === null && cat.type === type,
      ),
    [parentCategories, type],
  );

  const parentSelectOptions = useMemo<CustomSelectOption[]>(
    () => [
      {
        value: '',
        label: 'Jadikan Kategori Induk',
        description: 'Kategori tingkat utama',
        icon: 'tag',
        color: '#64748B',
      },
      ...compatibleParents.map((parent) => ({
        value: parent.id,
        label: parent.name,
        description: 'Jadikan Sub-Kategori di bawah induk ini',
        icon: parent.icon,
        color: parent.color,
      })),
    ],
    [compatibleParents],
  );

  const currentParentName = useMemo(() => {
    if (!parentId) return null;
    return parentCategories.find((p) => p.id === parentId)?.name ?? null;
  }, [parentCategories, parentId]);

  const filteredIcons = useMemo(() => {
    const query = iconQuery.trim().toLowerCase();
    if (!query) return AVAILABLE_CATEGORY_ICONS;
    return AVAILABLE_CATEGORY_ICONS.filter((key) => key.includes(query));
  }, [iconQuery]);

  const handleChangeType = (nextType: CategoryType) => {
    setType(nextType);
    // Reset parent jika tipe kategori induk tidak cocok
    if (parentId) {
      const currentParent = parentCategories.find((p) => p.id === parentId);
      if (!currentParent || currentParent.type !== nextType) {
        setParentId('');
      }
    }
  };

  const handleParentChange = (nextParentId: string) => {
    setParentId(nextParentId);
    if (nextParentId) {
      const parent = parentCategories.find((p) => p.id === nextParentId);
      if (parent) {
        setColor(parent.color);
      }
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage('Nama kategori wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (category) {
        await onSubmit({
          mode: 'edit',
          id: category.id,
          dto: {
            name: trimmedName,
            icon,
            color,
          },
        });
      } else {
        await onSubmit({
          mode: 'create',
          dto: {
            parent_id: parentId ? parentId : null,
            name: trimmedName,
            type,
            icon,
            color,
          },
        });
      }
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menyimpan kategori.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isEditing
          ? 'Edit Kategori'
          : parentId
            ? 'Tambah Sub-Kategori'
            : 'Tambah Kategori Baru'
      }
      description={
        isEditing
          ? 'Ubah nama, ikon, atau warna kategori ini.'
          : 'Mendukung maksimal 2 tingkat: Kategori Induk dan Sub-Kategori.'
      }
      size="md"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {/* Live Preview */}
        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-elevated border border-border-subtle">
          <div className="flex items-center gap-3 min-w-0">
            <CategoryIcon iconName={icon} color={color} size="md" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-primary truncate">
                {name.trim() || 'Nama Kategori'}
              </p>
              <p className="text-xs text-muted truncate">
                {currentParentName
                  ? `Sub-Kategori · ${currentParentName}`
                  : 'Kategori Induk'}
              </p>
            </div>
          </div>

          <Badge variant={type === 'income' ? 'income' : 'expense'}>
            {type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
          </Badge>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-expense-soft border border-expense/40 px-3.5 py-2.5 text-xs font-medium text-expense"
          >
            {errorMessage}
          </div>
        )}

        {/* Tipe & Hirarki hanya diatur saat Create (kontrak UpdateCategoryDTO) */}
        {!isEditing && (
          <>
            <div>
              <span className="block text-sm font-medium text-secondary mb-1.5">
                Tipe Kategori
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { value: 'expense', label: 'Pengeluaran' },
                    { value: 'income', label: 'Pemasukan' },
                  ] as const
                ).map((item) => {
                  const selected = type === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => handleChangeType(item.value)}
                      className={[
                        'h-10 px-3 rounded-xl text-sm font-semibold transition-all cursor-pointer',
                        selected
                          ? 'bg-accent-soft text-accent border-[1.5px] border-border-strong shadow-[var(--shadow-neo)]'
                          : 'bg-surface text-secondary border-[1.5px] border-border-subtle hover:bg-surface-elevated hover:text-primary',
                      ].join(' ')}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <CustomSelect
              label="Kategori Induk (Opsional)"
              sheetTitle="Pilih Kategori Induk"
              value={parentId}
              onChange={handleParentChange}
              options={parentSelectOptions}
              helperText="Biarkan sebagai Kategori Induk, atau pilih salah satu induk untuk membuat Sub-Kategori."
            />
          </>
        )}

        <Input
          label="Nama Kategori"
          placeholder={
            parentId
              ? 'Mis. Kopi Pagi, Parkir Kampus'
              : 'Mis. Makanan & Minuman, Gaji'
          }
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          required
          autoFocus
        />

        {/* Pemilih Warna */}
        <div>
          <span className="block text-sm font-medium text-secondary mb-2">
            Warna Kategori
          </span>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLOR_PALETTE.map((swatch) => {
              const selected = color.toLowerCase() === swatch.toLowerCase();
              return (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setColor(swatch)}
                  aria-label={`Pilih warna ${swatch}`}
                  aria-pressed={selected}
                  className={[
                    'w-8 h-8 rounded-full flex items-center justify-center transition-transform cursor-pointer',
                    selected
                      ? 'border-2 border-border-strong shadow-[var(--shadow-neo)] scale-105'
                      : 'border border-border-subtle hover:scale-105',
                  ].join(' ')}
                  style={{ backgroundColor: swatch }}
                >
                  {selected && (
                    <Check
                      className="h-4 w-4 text-on-danger drop-shadow-sm"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pemilih Ikon lucide-react */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-secondary">
              Ikon Kategori
            </span>
            <span className="text-[11px] font-mono text-muted">{icon}</span>
          </div>

          <Input
            placeholder="Cari ikon (mis. coffee, car, wallet, heart)..."
            value={iconQuery}
            onChange={(e) => setIconQuery(e.target.value)}
            leftAddon={<Search className="h-4 w-4" />}
          />

          <div className="max-h-40 overflow-y-auto p-1.5 rounded-xl bg-surface-elevated border border-border-subtle">
            {filteredIcons.length === 0 ? (
              <p className="text-xs text-muted text-center py-4">
                Ikon tidak ditemukan untuk kata kunci tersebut.
              </p>
            ) : (
              <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5">
                {filteredIcons.map((iconKey) => {
                  const selected = icon === iconKey;
                  return (
                    <button
                      key={iconKey}
                      type="button"
                      onClick={() => setIcon(iconKey)}
                      aria-label={`Pilih ikon ${iconKey}`}
                      title={iconKey}
                      aria-pressed={selected}
                      className={[
                        'flex items-center justify-center p-1.5 rounded-xl transition-all cursor-pointer',
                        selected
                          ? 'bg-surface border-[1.5px] border-border-strong shadow-[var(--shadow-neo)]'
                          : 'bg-transparent border border-transparent hover:bg-surface',
                      ].join(' ')}
                    >
                      <CategoryIcon
                        iconName={iconKey}
                        color={color}
                        size="sm"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-border-subtle flex items-center justify-end gap-2">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
          >
            {isEditing ? 'Simpan Perubahan' : 'Buat Kategori'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
