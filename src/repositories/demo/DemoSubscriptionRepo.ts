import { emitDataChanged } from '../../lib/dataEvents';
import { DEMO_USER_ID, roundMoney } from '../../lib/demoSeed';
import { advanceBillingDate } from '../../services/subscriptionService';
import type {
  CreateSubscriptionInput,
  ISubscriptionRepo,
  RecordSubscriptionPaymentInput,
  RecordSubscriptionPaymentResult,
  Subscription,
  Transaction,
  UpdateSubscriptionInput,
} from '../../types';
import {
  generateDemoId,
  loadDemoDatabase,
  saveDemoDatabase,
} from './DemoStorage';

export class DemoSubscriptionRepo implements ISubscriptionRepo {
  async list(): Promise<Subscription[]> {
    const db = loadDemoDatabase();
    return db.subscriptions.slice().sort((a, b) => {
      const dateCmp = a.next_billing_date.localeCompare(b.next_billing_date);
      if (dateCmp !== 0) return dateCmp;
      return a.created_at.localeCompare(b.created_at);
    });
  }

  async getById(id: string): Promise<Subscription | null> {
    const db = loadDemoDatabase();
    return db.subscriptions.find((sub) => sub.id === id) ?? null;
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

    const db = loadDemoDatabase();
    const walletId = input.wallet_id ? input.wallet_id : null;
    if (walletId) {
      const wallet = db.wallets.find((w) => w.id === walletId);
      if (!wallet) {
        throw new Error('Dompet default tidak ditemukan.');
      }
      if (wallet.currency !== input.currency) {
        throw new Error(
          `Mata uang dompet (${wallet.currency}) harus sama dengan mata uang langganan (${input.currency}).`,
        );
      }
    }

    const categoryId = input.category_id ? input.category_id : null;
    if (categoryId) {
      const category = db.categories.find((c) => c.id === categoryId);
      if (!category) {
        throw new Error('Kategori tidak ditemukan.');
      }
    }

    const rawReminder = Number(input.reminder_days_before ?? 3);
    const reminderDays = Number.isFinite(rawReminder)
      ? Math.max(0, Math.round(rawReminder))
      : 3;

    const now = new Date().toISOString();
    const created: Subscription = {
      id: generateDemoId('sub'),
      user_id: DEMO_USER_ID,
      name,
      currency: input.currency,
      amount,
      billing_cycle: input.billing_cycle,
      next_billing_date: input.next_billing_date,
      wallet_id: walletId,
      category_id: categoryId,
      reminder_days_before: reminderDays,
      status: input.status ?? 'active',
      note: input.note?.trim() ? input.note.trim() : null,
      created_at: now,
      updated_at: now,
    };

    db.subscriptions.push(created);
    saveDemoDatabase(db);

    emitDataChanged('subscriptions');

    return created;
  }

  async update(
    id: string,
    input: UpdateSubscriptionInput,
  ): Promise<Subscription> {
    const db = loadDemoDatabase();
    const index = db.subscriptions.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error('Langganan tidak ditemukan.');
    }

    const existing = db.subscriptions[index];

    const nextName =
      input.name !== undefined ? input.name.trim() : existing.name;
    if (!nextName) {
      throw new Error('Nama layanan langganan wajib diisi.');
    }

    const nextAmount =
      input.amount !== undefined
        ? roundMoney(Number(input.amount))
        : existing.amount;
    if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
      throw new Error('Nominal langganan harus lebih besar dari 0.');
    }

    const nextCurrency = input.currency ?? existing.currency;
    const nextBillingDate =
      input.next_billing_date !== undefined
        ? input.next_billing_date
        : existing.next_billing_date;

    if (!nextBillingDate) {
      throw new Error('Tanggal tagih berikutnya wajib dipilih.');
    }

    let nextWalletId =
      input.wallet_id !== undefined
        ? input.wallet_id || null
        : existing.wallet_id;

    if (nextWalletId) {
      const wallet = db.wallets.find((w) => w.id === nextWalletId);
      if (!wallet) {
        nextWalletId = null;
      } else if (wallet.currency !== nextCurrency) {
        throw new Error(
          `Mata uang dompet (${wallet.currency}) harus sama dengan mata uang langganan (${nextCurrency}).`,
        );
      }
    }

    const nextCategoryId =
      input.category_id !== undefined
        ? input.category_id || null
        : existing.category_id;

    const updated: Subscription = {
      ...existing,
      name: nextName,
      currency: nextCurrency,
      amount: nextAmount,
      billing_cycle: input.billing_cycle ?? existing.billing_cycle,
      next_billing_date: nextBillingDate,
      wallet_id: nextWalletId,
      category_id: nextCategoryId,
      reminder_days_before:
        input.reminder_days_before !== undefined
          ? Number.isFinite(Number(input.reminder_days_before))
            ? Math.max(0, Math.round(Number(input.reminder_days_before)))
            : existing.reminder_days_before
          : existing.reminder_days_before,
      status: input.status ?? existing.status,
      note:
        input.note !== undefined
          ? input.note?.trim()
            ? input.note.trim()
            : null
          : existing.note,
      updated_at: new Date().toISOString(),
    };

    db.subscriptions[index] = updated;
    saveDemoDatabase(db);

    emitDataChanged('subscriptions');

    return updated;
  }

  async delete(id: string): Promise<void> {
    const db = loadDemoDatabase();
    const index = db.subscriptions.findIndex((s) => s.id === id);
    if (index === -1) return;

    db.subscriptions.splice(index, 1);

    // Selaras dengan ON DELETE SET NULL pada public.transactions.subscription_id
    for (const tx of db.transactions) {
      if (tx.subscription_id === id || tx.subscriptionId === id) {
        tx.subscription_id = null;
        tx.subscriptionId = null;
      }
    }

    saveDemoDatabase(db);

    emitDataChanged('subscriptions');
    emitDataChanged('transactions');
  }

  async recordPayment(
    input: RecordSubscriptionPaymentInput,
  ): Promise<RecordSubscriptionPaymentResult> {
    const db = loadDemoDatabase();
    const subIndex = db.subscriptions.findIndex(
      (s) => s.id === input.subscription_id,
    );
    if (subIndex === -1) {
      throw new Error('Langganan tidak ditemukan.');
    }

    const sub = db.subscriptions[subIndex];

    const amount = roundMoney(Number(input.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Nominal pembayaran harus lebih besar dari 0.');
    }

    if (!input.wallet_id) {
      throw new Error('Pilih dompet aktif untuk mencatat pembayaran langganan.');
    }

    const wallet = db.wallets.find((w) => w.id === input.wallet_id);
    if (!wallet) {
      throw new Error('Dompet pembayaran tidak ditemukan.');
    }
    if (wallet.is_archived) {
      throw new Error(
        'Dompet yang dipilih sedang diarsipkan. Pilih dompet aktif lainnya.',
      );
    }
    if (wallet.currency !== sub.currency) {
      throw new Error(
        `Mata uang dompet (${wallet.currency}) harus sama dengan mata uang langganan (${sub.currency}).`,
      );
    }

    if (!input.payment_date) {
      throw new Error('Tanggal bayar wajib dipilih.');
    }

    const now = new Date().toISOString();
    const note = input.note?.trim()
      ? input.note.trim()
      : `Langganan: ${sub.name}`;

    // 1) Buat transaksi expense di demo store dengan referensi subscription_id
    const createdTx: Transaction = {
      id: generateDemoId('tx'),
      user_id: DEMO_USER_ID,
      type: 'expense',
      wallet_id: wallet.id,
      destination_wallet_id: null,
      category_id: sub.category_id,
      amount,
      destination_amount: null,
      transaction_date: input.payment_date,
      note,
      subscription_id: sub.id,
      subscriptionId: sub.id,
      created_at: now,
      updated_at: now,
    };

    db.transactions.push(createdTx);

    // 2) Kurangi saldo dompet demo (identik dengan trigger sync_wallet_balance_on_transaction)
    wallet.current_balance = roundMoney(wallet.current_balance - amount);
    wallet.updated_at = now;

    // 3) Majukan next_billing_date 1 siklus
    const updatedSub: Subscription = {
      ...sub,
      next_billing_date: advanceBillingDate(
        sub.next_billing_date,
        sub.billing_cycle,
      ),
      updated_at: now,
    };
    db.subscriptions[subIndex] = updatedSub;

    saveDemoDatabase(db);

    emitDataChanged('subscriptions');
    emitDataChanged('transactions');
    emitDataChanged('wallets');

    return {
      transactionId: createdTx.id,
      subscription: updatedSub,
    };
  }
}
