import type { SupabaseClient } from '@supabase/supabase-js';
import { roundMoney } from '../../lib/currency';
import { emitDataChanged } from '../../lib/dataEvents';
import type {
  CreateSubscriptionInput,
  ISubscriptionRepo,
  RecordSubscriptionPaymentInput,
  RecordSubscriptionPaymentResult,
  Subscription,
  UpdateSubscriptionInput,
} from '../../types';

interface SubscriptionRow {
  id: string;
  user_id: string;
  name: string;
  currency: Subscription['currency'];
  amount: string | number;
  billing_cycle: Subscription['billing_cycle'];
  next_billing_date: string;
  wallet_id: string | null;
  category_id: string | null;
  reminder_days_before: number | string;
  status: Subscription['status'];
  note: string | null;
  created_at: string;
  updated_at: string;
}

function mapSubscriptionRow(row: SubscriptionRow): Subscription {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    currency: row.currency,
    amount: Number(row.amount),
    billing_cycle: row.billing_cycle,
    next_billing_date: row.next_billing_date,
    wallet_id: row.wallet_id,
    category_id: row.category_id,
    reminder_days_before: Number(row.reminder_days_before ?? 3),
    status: row.status,
    note: row.note,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export class SupabaseSubscriptionRepo implements ISubscriptionRepo {
  private readonly client: SupabaseClient;
  private readonly userId: string;

  constructor(client: SupabaseClient, userId: string) {
    this.client = client;
    this.userId = userId;
  }

  async list(): Promise<Subscription[]> {
    const { data, error } = await this.client
      .from('subscriptions')
      .select('*')
      .eq('user_id', this.userId)
      .order('next_billing_date', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return (data as SubscriptionRow[]).map(mapSubscriptionRow);
  }

  async getById(id: string): Promise<Subscription | null> {
    const { data, error } = await this.client
      .from('subscriptions')
      .select('*')
      .eq('id', id)
      .eq('user_id', this.userId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return data ? mapSubscriptionRow(data as SubscriptionRow) : null;
  }

  async create(input: CreateSubscriptionInput): Promise<Subscription> {
    const name = input.name.trim();
    if (!name) {
      throw new Error('Nama layanan langganan wajib diisi.');
    }

    const amount = roundMoney(Number(input.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Nominal langganan harus lebih besar dari 0.');
    }

    if (!input.next_billing_date) {
      throw new Error('Tanggal tagih berikutnya wajib dipilih.');
    }

    const rawReminder = Number(input.reminder_days_before ?? 3);
    const reminderDays = Number.isFinite(rawReminder)
      ? Math.max(0, Math.round(rawReminder))
      : 3;

    const payload = {
      user_id: this.userId,
      name,
      currency: input.currency,
      amount,
      billing_cycle: input.billing_cycle,
      next_billing_date: input.next_billing_date,
      wallet_id: input.wallet_id ? input.wallet_id : null,
      category_id: input.category_id ? input.category_id : null,
      reminder_days_before: reminderDays,
      status: input.status ?? 'active',
      note: input.note?.trim() ? input.note.trim() : null,
    };

    const { data, error } = await this.client
      .from('subscriptions')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    emitDataChanged('subscriptions');

    return mapSubscriptionRow(data as SubscriptionRow);
  }

  async update(
    id: string,
    input: UpdateSubscriptionInput,
  ): Promise<Subscription> {
    const patch: Record<string, unknown> = {};

    if (input.name !== undefined) {
      const name = input.name.trim();
      if (!name) {
        throw new Error('Nama layanan langganan wajib diisi.');
      }
      patch.name = name;
    }

    if (input.currency !== undefined) {
      patch.currency = input.currency;
    }

    if (input.amount !== undefined) {
      const amount = roundMoney(Number(input.amount));
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('Nominal langganan harus lebih besar dari 0.');
      }
      patch.amount = amount;
    }

    if (input.billing_cycle !== undefined) {
      patch.billing_cycle = input.billing_cycle;
    }

    if (input.next_billing_date !== undefined) {
      if (!input.next_billing_date) {
        throw new Error('Tanggal tagih berikutnya wajib dipilih.');
      }
      patch.next_billing_date = input.next_billing_date;
    }

    if (input.wallet_id !== undefined) {
      patch.wallet_id = input.wallet_id ? input.wallet_id : null;
    }

    if (input.category_id !== undefined) {
      patch.category_id = input.category_id ? input.category_id : null;
    }

    if (input.reminder_days_before !== undefined) {
      const rawReminder = Number(input.reminder_days_before);
      patch.reminder_days_before = Number.isFinite(rawReminder)
        ? Math.max(0, Math.round(rawReminder))
        : 3;
    }

    if (input.status !== undefined) {
      patch.status = input.status;
    }

    if (input.note !== undefined) {
      patch.note = input.note?.trim() ? input.note.trim() : null;
    }

    const { data, error } = await this.client
      .from('subscriptions')
      .update(patch)
      .eq('id', id)
      .eq('user_id', this.userId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    emitDataChanged('subscriptions');

    return mapSubscriptionRow(data as SubscriptionRow);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.client
      .from('subscriptions')
      .delete()
      .eq('id', id)
      .eq('user_id', this.userId);

    if (error) {
      throw new Error(error.message);
    }

    emitDataChanged('subscriptions');
    emitDataChanged('transactions');
  }

  async recordPayment(
    input: RecordSubscriptionPaymentInput,
  ): Promise<RecordSubscriptionPaymentResult> {
    const amount = roundMoney(Number(input.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Nominal pembayaran harus lebih besar dari 0.');
    }

    if (!input.wallet_id) {
      throw new Error('Pilih dompet aktif untuk mencatat pembayaran langganan.');
    }

    if (!input.payment_date) {
      throw new Error('Tanggal bayar wajib dipilih.');
    }

    const { data, error } = await this.client.rpc(
      'record_subscription_payment',
      {
        p_subscription_id: input.subscription_id,
        p_wallet_id: input.wallet_id,
        p_amount: amount,
        p_payment_date: input.payment_date,
        p_note: input.note?.trim() ? input.note.trim() : null,
      },
    );

    if (error) {
      throw new Error(error.message);
    }

    const transactionId = typeof data === 'string' ? data : String(data ?? '');

    const updatedSubscription = await this.getById(input.subscription_id);
    if (!updatedSubscription) {
      throw new Error(
        'Pembayaran tercatat, namun gagal memuat jadwal langganan terbaru.',
      );
    }

    emitDataChanged('subscriptions');
    emitDataChanged('transactions');
    emitDataChanged('wallets');

    return {
      transactionId,
      subscription: updatedSubscription,
    };
  }
}
