import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CreateWalletDTO,
  IWalletRepository,
  UpdateWalletDTO,
  Wallet,
} from '../../types';

interface WalletRow {
  id: string;
  user_id: string;
  name: string;
  currency: Wallet['currency'];
  type: Wallet['type'];
  icon: string;
  color: string;
  initial_balance: string | number;
  current_balance: string | number;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

function mapWalletRow(row: WalletRow): Wallet {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    currency: row.currency,
    type: row.type,
    icon: row.icon,
    color: row.color,
    initial_balance: Number(row.initial_balance),
    current_balance: Number(row.current_balance),
    is_archived: Boolean(row.is_archived),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export class SupabaseWalletRepo implements IWalletRepository {
  private readonly client: SupabaseClient;
  private readonly userId: string;

  constructor(client: SupabaseClient, userId: string) {
    this.client = client;
    this.userId = userId;
  }

  async getAll(includeArchived: boolean = false): Promise<Wallet[]> {
    let query = this.client
      .from('wallets')
      .select('*')
      .eq('user_id', this.userId)
      .order('created_at', { ascending: true });

    if (!includeArchived) {
      query = query.eq('is_archived', false);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }

    return (data as WalletRow[]).map(mapWalletRow);
  }

  async getById(id: string): Promise<Wallet | null> {
    const { data, error } = await this.client
      .from('wallets')
      .select('*')
      .eq('id', id)
      .eq('user_id', this.userId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return data ? mapWalletRow(data as WalletRow) : null;
  }

  async create(dto: CreateWalletDTO): Promise<Wallet> {
    const trimmedName = dto.name.trim();
    if (!trimmedName) {
      throw new Error('Nama dompet tidak boleh kosong.');
    }

    const initialBalance = Number(dto.initial_balance) || 0;

    const { data, error } = await this.client
      .from('wallets')
      .insert({
        user_id: this.userId,
        name: trimmedName,
        currency: dto.currency,
        type: dto.type,
        icon: dto.icon || 'wallet',
        color: dto.color || '#10B981',
        initial_balance: initialBalance,
      })
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return mapWalletRow(data as WalletRow);
  }

  async update(id: string, dto: UpdateWalletDTO): Promise<Wallet> {
    const patch: Record<string, unknown> = {};

    if (dto.name !== undefined) {
      const trimmedName = dto.name.trim();
      if (!trimmedName) {
        throw new Error('Nama dompet tidak boleh kosong.');
      }
      patch.name = trimmedName;
    }
    if (dto.type !== undefined) patch.type = dto.type;
    if (dto.icon !== undefined) patch.icon = dto.icon;
    if (dto.color !== undefined) patch.color = dto.color;
    if (dto.initial_balance !== undefined) {
      patch.initial_balance = Number(dto.initial_balance) || 0;
    }
    if (dto.is_archived !== undefined) patch.is_archived = dto.is_archived;

    const { data, error } = await this.client
      .from('wallets')
      .update(patch)
      .eq('id', id)
      .eq('user_id', this.userId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return mapWalletRow(data as WalletRow);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.client
      .from('wallets')
      .delete()
      .eq('id', id)
      .eq('user_id', this.userId);

    if (error) {
      throw new Error(error.message);
    }
  }
}
