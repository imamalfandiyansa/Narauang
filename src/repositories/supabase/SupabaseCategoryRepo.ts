import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Category,
  CreateCategoryDTO,
  ICategoryRepository,
  UpdateCategoryDTO,
} from '../../types';

interface CategoryRow {
  id: string;
  user_id: string;
  parent_id: string | null;
  name: string;
  type: Category['type'];
  icon: string;
  color: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

function mapCategoryRow(row: CategoryRow): Category {
  return {
    id: row.id,
    user_id: row.user_id,
    parent_id: row.parent_id,
    name: row.name,
    type: row.type,
    icon: row.icon,
    color: row.color,
    is_default: Boolean(row.is_default),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export class SupabaseCategoryRepo implements ICategoryRepository {
  private readonly client: SupabaseClient;
  private readonly userId: string;

  constructor(client: SupabaseClient, userId: string) {
    this.client = client;
    this.userId = userId;
  }

  async getAll(): Promise<Category[]> {
    const { data, error } = await this.client
      .from('categories')
      .select('*')
      .eq('user_id', this.userId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return (data as CategoryRow[]).map(mapCategoryRow);
  }

  async create(dto: CreateCategoryDTO): Promise<Category> {
    const trimmedName = dto.name.trim();
    if (!trimmedName) {
      throw new Error('Nama kategori tidak boleh kosong.');
    }

    const { data, error } = await this.client
      .from('categories')
      .insert({
        user_id: this.userId,
        parent_id: dto.parent_id,
        name: trimmedName,
        type: dto.type,
        icon: dto.icon || 'tag',
        color: dto.color || '#6366F1',
        is_default: false,
      })
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return mapCategoryRow(data as CategoryRow);
  }

  async update(id: string, dto: UpdateCategoryDTO): Promise<Category> {
    const patch: Record<string, unknown> = {};

    if (dto.name !== undefined) {
      const trimmedName = dto.name.trim();
      if (!trimmedName) {
        throw new Error('Nama kategori tidak boleh kosong.');
      }
      patch.name = trimmedName;
    }
    if (dto.icon !== undefined) patch.icon = dto.icon;
    if (dto.color !== undefined) patch.color = dto.color;

    const { data, error } = await this.client
      .from('categories')
      .update(patch)
      .eq('id', id)
      .eq('user_id', this.userId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return mapCategoryRow(data as CategoryRow);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.client
      .from('categories')
      .delete()
      .eq('id', id)
      .eq('user_id', this.userId);

    if (error) {
      throw new Error(error.message);
    }
  }
}
