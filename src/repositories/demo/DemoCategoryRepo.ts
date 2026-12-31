import { DEMO_USER_ID } from '../../lib/demoSeed';
import type {
  Category,
  CreateCategoryDTO,
  ICategoryRepository,
  UpdateCategoryDTO,
} from '../../types';
import {
  generateDemoId,
  loadDemoDatabase,
  saveDemoDatabase,
} from './DemoStorage';

export class DemoCategoryRepo implements ICategoryRepository {
  async getAll(): Promise<Category[]> {
    const db = loadDemoDatabase();
    return db.categories
      .slice()
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }

  async create(dto: CreateCategoryDTO): Promise<Category> {
    const trimmedName = dto.name.trim();
    if (!trimmedName) {
      throw new Error('Nama kategori tidak boleh kosong.');
    }

    const db = loadDemoDatabase();

    // Identik dengan trigger enforce_two_level_category di docs/DATABASE.sql
    if (dto.parent_id !== null) {
      const parent = db.categories.find((c) => c.id === dto.parent_id);
      if (!parent) {
        throw new Error('Kategori induk tidak ditemukan.');
      }
      if (parent.parent_id !== null) {
        throw new Error(
          'Struktur kategori hanya mendukung maksimal 2 tingkat (Induk dan Sub-Kategori).',
        );
      }
      if (parent.type !== dto.type) {
        throw new Error(
          'Tipe sub-kategori harus sama dengan tipe kategori induknya.',
        );
      }
    }

    const now = new Date().toISOString();
    const category: Category = {
      id: generateDemoId('cat'),
      user_id: DEMO_USER_ID,
      parent_id: dto.parent_id,
      name: trimmedName,
      type: dto.type,
      icon: dto.icon || 'tag',
      color: dto.color || '#6366F1',
      is_default: false,
      created_at: now,
      updated_at: now,
    };

    db.categories.push(category);
    saveDemoDatabase(db);
    return category;
  }

  async update(id: string, dto: UpdateCategoryDTO): Promise<Category> {
    const db = loadDemoDatabase();
    const index = db.categories.findIndex((c) => c.id === id);
    if (index === -1) {
      throw new Error('Kategori tidak ditemukan.');
    }

    const existing = db.categories[index];
    const nextName =
      dto.name !== undefined ? dto.name.trim() : existing.name;
    if (!nextName) {
      throw new Error('Nama kategori tidak boleh kosong.');
    }

    const updated: Category = {
      ...existing,
      name: nextName,
      icon: dto.icon ?? existing.icon,
      color: dto.color ?? existing.color,
      updated_at: new Date().toISOString(),
    };

    db.categories[index] = updated;
    saveDemoDatabase(db);
    return updated;
  }

  async delete(id: string): Promise<void> {
    const db = loadDemoDatabase();

    // Kumpulkan ID kategori ini beserta seluruh sub-kategorinya (ON DELETE CASCADE)
    const idsToDelete = new Set<string>([id]);
    for (const cat of db.categories) {
      if (cat.parent_id === id) {
        idsToDelete.add(cat.id);
      }
    }

    // Identik dengan ON DELETE SET NULL pada transactions.category_id & subscriptions.category_id
    db.transactions = db.transactions.map((tx) =>
      tx.category_id && idsToDelete.has(tx.category_id)
        ? { ...tx, category_id: null }
        : tx,
    );
    db.subscriptions = db.subscriptions.map((sub) =>
      sub.category_id && idsToDelete.has(sub.category_id)
        ? { ...sub, category_id: null }
        : sub,
    );

    db.categories = db.categories.filter((c) => !idsToDelete.has(c.id));
    saveDemoDatabase(db);
  }
}
