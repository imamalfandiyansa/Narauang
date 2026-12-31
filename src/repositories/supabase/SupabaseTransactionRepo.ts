import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CreateTransactionDTO,
  ITransactionRepository,
  Transaction,
  TransactionFilter,
  UpdateTransactionDTO,
} from '../../types';

interface TransactionRow {
  id: string;
  user_id: string;
  type: Transaction['type'];
  wallet_id: string;
  destination_wallet_id: string | null;
  category_id: string | null;
  amount: string | number;
  destination_amount: string | number | null;
  transaction_date: string;
  note: string | null;
  subscription_id?: string | null;
  created_at: string;
  updated_at: string;
}

function mapTransactionRow(row: TransactionRow): Transaction {
  const subscriptionId = row.subscription_id ?? null;
  return {
    id: row.id,
    user_id: row.user_id,
    type: row.type,
    wallet_id: row.wallet_id,
    destination_wallet_id: row.destination_wallet_id,
    category_id: row.category_id,
    amount: Number(row.amount),
    destination_amount:
      row.destination_amount === null || row.destination_amount === undefined
        ? null
        : Number(row.destination_amount),
    transaction_date: row.transaction_date,
    note: row.note,
    subscription_id: subscriptionId,
    subscriptionId,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

interface TransactionDbPayload {
  type: Transaction['type'];
  wallet_id: string;
  destination_wallet_id: string | null;
  category_id: string | null;
  amount: number;
  destination_amount: number | null;
  transaction_date: string;
  note: string | null;
}

function toDbPayload(dto: CreateTransactionDTO): TransactionDbPayload {
  const note = dto.note?.trim() ? dto.note.trim() : null;

  if (dto.type === 'transfer') {
    return {
      type: 'transfer',
      wallet_id: dto.wallet_id,
      destination_wallet_id: dto.destination_wallet_id,
      category_id: null,
      amount: Number(dto.amount),
      destination_amount: Number(dto.destination_amount),
      transaction_date: dto.transaction_date,
      note,
    };
  }

  return {
    type: dto.type,
    wallet_id: dto.wallet_id,
    destination_wallet_id: null,
    category_id: dto.category_id,
    amount: Number(dto.amount),
    destination_amount: null,
    transaction_date: dto.transaction_date,
    note,
  };
}

export class SupabaseTransactionRepo implements ITransactionRepository {
  private readonly client: SupabaseClient;
  private readonly userId: string;

  constructor(client: SupabaseClient, userId: string) {
    this.client = client;
    this.userId = userId;
  }

  async getList(filter?: TransactionFilter): Promise<Transaction[]> {
    let query = this.client
      .from('transactions')
      .select('*')
      .eq('user_id', this.userId);

    if (filter?.startDate) {
      query = query.gte('transaction_date', filter.startDate);
    }
    if (filter?.endDate) {
      query = query.lte('transaction_date', filter.endDate);
    }
    if (filter?.walletId) {
      query = query.or(
        `wallet_id.eq.${filter.walletId},destination_wallet_id.eq.${filter.walletId}`,
      );
    }
    if (filter?.type) {
      query = query.eq('type', filter.type);
    }
    if (filter?.categoryId) {
      query = query.eq('category_id', filter.categoryId);
    }
    if (filter?.search?.trim()) {
      query = query.ilike('note', `%${filter.search.trim()}%`);
    }

    query = query
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (filter?.limit && filter.limit > 0) {
      query = query.limit(filter.limit);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }

    return (data as TransactionRow[]).map(mapTransactionRow);
  }

  async getById(id: string): Promise<Transaction | null> {
    const { data, error } = await this.client
      .from('transactions')
      .select('*')
      .eq('id', id)
      .eq('user_id', this.userId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return data ? mapTransactionRow(data as TransactionRow) : null;
  }

  async create(dto: CreateTransactionDTO): Promise<Transaction> {
    const payload = {
      user_id: this.userId,
      ...toDbPayload(dto),
    };

    const { data, error } = await this.client
      .from('transactions')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return mapTransactionRow(data as TransactionRow);
  }

  async update(id: string, dto: UpdateTransactionDTO): Promise<Transaction> {
    const payload = toDbPayload(dto);

    const { data, error } = await this.client
      .from('transactions')
      .update(payload)
      .eq('id', id)
      .eq('user_id', this.userId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return mapTransactionRow(data as TransactionRow);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.client
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', this.userId);

    if (error) {
      throw new Error(error.message);
    }
  }
}
