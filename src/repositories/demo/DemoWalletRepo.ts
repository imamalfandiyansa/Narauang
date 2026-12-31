import { DEMO_USER_ID, roundMoney } from '../../lib/demoSeed';
import type {
  CreateWalletDTO,
  IWalletRepository,
  UpdateWalletDTO,
  Wallet,
} from '../../types';
import {
  generateDemoId,
  loadDemoDatabase,
  saveDemoDatabase,
} from './DemoStorage';

export class DemoWalletRepo implements IWalletRepository {
  async getAll(includeArchived: boolean = false): Promise<Wallet[]> {
    const db = loadDemoDatabase();
    const list = includeArchived
      ? db.wallets
      : db.wallets.filter((w) => !w.is_archived);

    return list
      .slice()
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }

  async getById(id: string): Promise<Wallet | null> {
    const db = loadDemoDatabase();
    return db.wallets.find((w) => w.id === id) ?? null;
  }

  async create(dto: CreateWalletDTO): Promise<Wallet> {
    const trimmedName = dto.name.trim();
    if (!trimmedName) {
      throw new Error('Nama dompet tidak boleh kosong.');
    }

    const db = loadDemoDatabase();
    const now = new Date().toISOString();
    const initialBalance = roundMoney(Number(dto.initial_balance) || 0);

    // Identik dengan trigger sync_wallet_initial_balance (INSERT):
    // current_balance diinisialisasi sama dengan initial_balance
    const wallet: Wallet = {
      id: generateDemoId('wallet'),
      user_id: DEMO_USER_ID,
      name: trimmedName,
      currency: dto.currency,
      type: dto.type,
      icon: dto.icon || 'wallet',
      color: dto.color || '#10B981',
      initial_balance: initialBalance,
      current_balance: initialBalance,
      is_archived: false,
      created_at: now,
      updated_at: now,
    };

    db.wallets.push(wallet);
    saveDemoDatabase(db);
    return wallet;
  }

  async update(id: string, dto: UpdateWalletDTO): Promise<Wallet> {
    const db = loadDemoDatabase();
    const index = db.wallets.findIndex((w) => w.id === id);
    if (index === -1) {
      throw new Error('Dompet tidak ditemukan.');
    }

    const existing = db.wallets[index];
    const nextName =
      dto.name !== undefined ? dto.name.trim() : existing.name;
    if (!nextName) {
      throw new Error('Nama dompet tidak boleh kosong.');
    }

    let nextInitialBalance = existing.initial_balance;
    let nextCurrentBalance = existing.current_balance;

    // Identik dengan trigger sync_wallet_initial_balance (UPDATE):
    // current_balance = OLD.current_balance + (NEW.initial_balance - OLD.initial_balance)
    if (dto.initial_balance !== undefined) {
      const parsedInitial = roundMoney(Number(dto.initial_balance) || 0);
      if (parsedInitial !== existing.initial_balance) {
        const delta = parsedInitial - existing.initial_balance;
        nextInitialBalance = parsedInitial;
        nextCurrentBalance = roundMoney(existing.current_balance + delta);
      }
    }

    const updated: Wallet = {
      ...existing,
      name: nextName,
      type: dto.type ?? existing.type,
      icon: dto.icon ?? existing.icon,
      color: dto.color ?? existing.color,
      initial_balance: nextInitialBalance,
      current_balance: nextCurrentBalance,
      is_archived: dto.is_archived ?? existing.is_archived,
      updated_at: new Date().toISOString(),
    };

    db.wallets[index] = updated;
    saveDemoDatabase(db);
    return updated;
  }

  async delete(id: string): Promise<void> {
    const db = loadDemoDatabase();
    const exists = db.wallets.some((w) => w.id === id);
    if (!exists) return;

    // Identik dengan ON DELETE CASCADE + trigger AFTER DELETE di PostgreSQL:
    // Batalkan efek transfer pada dompet pasangan yang masih hidup sebelum menghapus transaksi
    const cascadeDeletedTxs = db.transactions.filter(
      (tx) => tx.wallet_id === id || tx.destination_wallet_id === id,
    );

    for (const tx of cascadeDeletedTxs) {
      if (tx.type === 'transfer') {
        if (tx.wallet_id !== id) {
          const source = db.wallets.find((w) => w.id === tx.wallet_id);
          if (source) {
            source.current_balance = roundMoney(
              source.current_balance + tx.amount,
            );
          }
        }
        if (
          tx.destination_wallet_id &&
          tx.destination_wallet_id !== id &&
          tx.destination_amount !== null
        ) {
          const dest = db.wallets.find(
            (w) => w.id === tx.destination_wallet_id,
          );
          if (dest) {
            dest.current_balance = roundMoney(
              dest.current_balance - tx.destination_amount,
            );
          }
        }
      }
    }

    db.transactions = db.transactions.filter(
      (tx) => tx.wallet_id !== id && tx.destination_wallet_id !== id,
    );

    // Selaras dengan ON DELETE SET NULL pada referensi wallet_id di debts & debt_payments
    for (const debt of db.debts) {
      if (debt.wallet_id === id) {
        debt.wallet_id = null;
        debt.affect_wallet = false;
      }
    }
    for (const payment of db.debt_payments) {
      if (payment.wallet_id === id) {
        payment.wallet_id = null;
      }
    }
    for (const sub of db.subscriptions) {
      if (sub.wallet_id === id) {
        sub.wallet_id = null;
      }
    }

    db.wallets = db.wallets.filter((w) => w.id !== id);
    saveDemoDatabase(db);
  }
}
