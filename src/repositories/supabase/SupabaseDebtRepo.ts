import type { SupabaseClient } from '@supabase/supabase-js';
import { roundMoney } from '../../lib/currency';
import { emitDataChanged } from '../../lib/dataEvents';
import type {
  CreateDebtInput,
  CreateDebtPaymentInput,
  Debt,
  DebtPayment,
  DebtType,
  IDebtRepository,
  UpdateDebtInput,
} from '../../types';

interface DebtRow {
  id: string;
  user_id: string;
  type: Debt['type'];
  person_name: string;
  currency: Debt['currency'];
  total_amount: string | number;
  paid_amount: string | number;
  status: Debt['status'];
  wallet_id: string | null;
  affect_wallet: boolean;
  debt_date: string;
  due_date: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

interface DebtPaymentRow {
  id: string;
  user_id: string;
  debt_id: string;
  debt_type: DebtPayment['debt_type'];
  wallet_id: string | null;
  amount: string | number;
  payment_date: string;
  note: string | null;
  created_at: string;
}

function mapDebtRow(row: DebtRow): Debt {
  return {
    id: row.id,
    user_id: row.user_id,
    type: row.type,
    person_name: row.person_name,
    currency: row.currency,
    total_amount: Number(row.total_amount),
    paid_amount: Number(row.paid_amount),
    status: row.status,
    wallet_id: row.wallet_id,
    affect_wallet: Boolean(row.affect_wallet),
    debt_date: row.debt_date,
    due_date: row.due_date,
    note: row.note,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapDebtPaymentRow(row: DebtPaymentRow): DebtPayment {
  return {
    id: row.id,
    user_id: row.user_id,
    debt_id: row.debt_id,
    debt_type: row.debt_type,
    wallet_id: row.wallet_id,
    amount: Number(row.amount),
    payment_date: row.payment_date,
    note: row.note,
    created_at: row.created_at,
  };
}

export class SupabaseDebtRepo implements IDebtRepository {
  private readonly client: SupabaseClient;
  private readonly userId: string;

  constructor(client: SupabaseClient, userId: string) {
    this.client = client;
    this.userId = userId;
  }

  async listDebts(): Promise<Debt[]> {
    const { data, error } = await this.client
      .from('debts')
      .select('*')
      .eq('user_id', this.userId)
      .order('debt_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return (data as DebtRow[]).map(mapDebtRow);
  }

  async listPayments(debtId?: string): Promise<DebtPayment[]> {
    let query = this.client
      .from('debt_payments')
      .select('*')
      .eq('user_id', this.userId);

    if (debtId) {
      query = query.eq('debt_id', debtId);
    }

    query = query
      .order('payment_date', { ascending: false })
      .order('created_at', { ascending: false });

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }

    return (data as DebtPaymentRow[]).map(mapDebtPaymentRow);
  }

  async createDebt(input: CreateDebtInput): Promise<Debt> {
    const personName = input.person_name.trim();
    if (!personName) {
      throw new Error('Nama orang atau penyedia PayLater wajib diisi.');
    }

    const totalAmount = roundMoney(Number(input.total_amount));
    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      throw new Error('Nominal hutang/piutang harus lebih besar dari 0.');
    }

    const affectWallet = Boolean(input.affect_wallet);
    const walletId = affectWallet ? (input.wallet_id ?? null) : null;
    if (affectWallet && !walletId) {
      throw new Error(
        'Pilih dompet terlebih dahulu jika saldo dompet langsung terpengaruh.',
      );
    }

    const payload = {
      user_id: this.userId,
      type: input.type,
      person_name: personName,
      currency: input.currency,
      total_amount: totalAmount,
      wallet_id: walletId,
      affect_wallet: affectWallet,
      debt_date: input.debt_date,
      due_date: input.due_date ? input.due_date : null,
      note: input.note?.trim() ? input.note.trim() : null,
    };

    const { data, error } = await this.client
      .from('debts')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    emitDataChanged('debts');
    emitDataChanged('wallets');

    return mapDebtRow(data as DebtRow);
  }

  async updateDebt(id: string, input: UpdateDebtInput): Promise<Debt> {
    const patch: Record<string, unknown> = {};

    if (input.type !== undefined) {
      patch.type = input.type;
    }

    if (input.person_name !== undefined) {
      const personName = input.person_name.trim();
      if (!personName) {
        throw new Error('Nama orang atau penyedia PayLater wajib diisi.');
      }
      patch.person_name = personName;
    }

    if (input.currency !== undefined) {
      patch.currency = input.currency;
    }

    if (input.total_amount !== undefined) {
      const totalAmount = roundMoney(Number(input.total_amount));
      if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
        throw new Error('Nominal hutang/piutang harus lebih besar dari 0.');
      }
      patch.total_amount = totalAmount;
    }

    if (input.affect_wallet !== undefined) {
      const affectWallet = Boolean(input.affect_wallet);
      patch.affect_wallet = affectWallet;
      if (!affectWallet) {
        patch.wallet_id = null;
      } else if (input.wallet_id !== undefined) {
        patch.wallet_id = input.wallet_id;
      }
    } else if (input.wallet_id !== undefined) {
      patch.wallet_id = input.wallet_id;
    }

    if (input.debt_date !== undefined) {
      patch.debt_date = input.debt_date;
    }

    if (input.due_date !== undefined) {
      patch.due_date = input.due_date ? input.due_date : null;
    }

    if (input.note !== undefined) {
      patch.note = input.note?.trim() ? input.note.trim() : null;
    }

    const { data, error } = await this.client
      .from('debts')
      .update(patch)
      .eq('id', id)
      .eq('user_id', this.userId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    emitDataChanged('debts');
    emitDataChanged('wallets');

    return mapDebtRow(data as DebtRow);
  }

  async deleteDebt(id: string): Promise<void> {
    const { error } = await this.client
      .from('debts')
      .delete()
      .eq('id', id)
      .eq('user_id', this.userId);

    if (error) {
      throw new Error(error.message);
    }

    emitDataChanged('debts');
    emitDataChanged('wallets');
  }

  async addPayment(input: CreateDebtPaymentInput): Promise<DebtPayment> {
    const amount = roundMoney(Number(input.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Nominal pembayaran harus lebih besar dari 0.');
    }

    let debtType: DebtType | undefined = input.debt_type;
    if (!debtType) {
      const { data: debtRow, error: debtErr } = await this.client
        .from('debts')
        .select('type')
        .eq('id', input.debt_id)
        .eq('user_id', this.userId)
        .single();

      if (debtErr || !debtRow) {
        throw new Error(
          debtErr?.message ?? 'Catatan hutang/piutang tidak ditemukan.',
        );
      }
      debtType = (debtRow as { type: DebtType }).type;
    }

    const payload = {
      user_id: this.userId,
      debt_id: input.debt_id,
      debt_type: debtType,
      wallet_id: input.wallet_id ? input.wallet_id : null,
      amount,
      payment_date: input.payment_date,
      note: input.note?.trim() ? input.note.trim() : null,
    };

    const { data, error } = await this.client
      .from('debt_payments')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    emitDataChanged('debts');
    emitDataChanged('wallets');

    return mapDebtPaymentRow(data as DebtPaymentRow);
  }

  async deletePayment(id: string): Promise<void> {
    const { error } = await this.client
      .from('debt_payments')
      .delete()
      .eq('id', id)
      .eq('user_id', this.userId);

    if (error) {
      throw new Error(error.message);
    }

    emitDataChanged('debts');
    emitDataChanged('wallets');
  }
}
