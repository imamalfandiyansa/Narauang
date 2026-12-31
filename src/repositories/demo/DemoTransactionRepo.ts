import { DEMO_USER_ID, roundMoney } from '../../lib/demoSeed';
import type {
  CreateTransactionDTO,
  ITransactionRepository,
  Transaction,
  TransactionFilter,
  UpdateTransactionDTO,
  Wallet,
} from '../../types';
import {
  generateDemoId,
  loadDemoDatabase,
  saveDemoDatabase,
} from './DemoStorage';

function validateTransactionDTO(
  dto: CreateTransactionDTO,
  wallets: Wallet[],
): void {
  if (!Number.isFinite(dto.amount) || dto.amount <= 0) {
    throw new Error('Nominal transaksi harus lebih besar dari 0.');
  }

  const sourceWallet = wallets.find((w) => w.id === dto.wallet_id);
  if (!sourceWallet) {
    throw new Error('Dompet asal tidak ditemukan.');
  }

  if (dto.type === 'transfer') {
    if (!dto.destination_wallet_id) {
      throw new Error('Dompet tujuan wajib dipilih untuk transaksi transfer.');
    }
    if (dto.destination_wallet_id === dto.wallet_id) {
      throw new Error('Dompet tujuan tidak boleh sama dengan dompet asal.');
    }
    const destWallet = wallets.find((w) => w.id === dto.destination_wallet_id);
    if (!destWallet) {
      throw new Error('Dompet tujuan tidak ditemukan.');
    }
    if (
      !Number.isFinite(dto.destination_amount) ||
      dto.destination_amount <= 0
    ) {
      throw new Error('Nominal tujuan transfer harus lebih besar dari 0.');
    }
  }
}

/**
 * Rumus 100% identik dengan trigger PostgreSQL `sync_wallet_balance_on_transaction`
 * (Tahap 1: Batalkan efek transaksi lama pada DELETE & UPDATE).
 */
function revertWalletBalanceEffect(wallets: Wallet[], oldTx: Transaction): void {
  const sourceWallet = wallets.find((w) => w.id === oldTx.wallet_id);

  if (oldTx.type === 'income') {
    if (sourceWallet) {
      sourceWallet.current_balance = roundMoney(
        sourceWallet.current_balance - oldTx.amount,
      );
    }
  } else if (oldTx.type === 'expense') {
    if (sourceWallet) {
      sourceWallet.current_balance = roundMoney(
        sourceWallet.current_balance + oldTx.amount,
      );
    }
  } else if (oldTx.type === 'transfer') {
    if (sourceWallet) {
      sourceWallet.current_balance = roundMoney(
        sourceWallet.current_balance + oldTx.amount,
      );
    }
    const destWallet = wallets.find(
      (w) => w.id === oldTx.destination_wallet_id,
    );
    if (destWallet && oldTx.destination_amount !== null) {
      destWallet.current_balance = roundMoney(
        destWallet.current_balance - oldTx.destination_amount,
      );
    }
  }
}

/**
 * Rumus 100% identik dengan trigger PostgreSQL `sync_wallet_balance_on_transaction`
 * (Tahap 2: Terapkan efek transaksi baru pada INSERT & UPDATE).
 */
function applyWalletBalanceEffect(wallets: Wallet[], newTx: Transaction): void {
  const sourceWallet = wallets.find((w) => w.id === newTx.wallet_id);

  if (newTx.type === 'income') {
    if (sourceWallet) {
      sourceWallet.current_balance = roundMoney(
        sourceWallet.current_balance + newTx.amount,
      );
    }
  } else if (newTx.type === 'expense') {
    if (sourceWallet) {
      sourceWallet.current_balance = roundMoney(
        sourceWallet.current_balance - newTx.amount,
      );
    }
  } else if (newTx.type === 'transfer') {
    if (sourceWallet) {
      sourceWallet.current_balance = roundMoney(
        sourceWallet.current_balance - newTx.amount,
      );
    }
    const destWallet = wallets.find(
      (w) => w.id === newTx.destination_wallet_id,
    );
    if (destWallet && newTx.destination_amount !== null) {
      destWallet.current_balance = roundMoney(
        destWallet.current_balance + newTx.destination_amount,
      );
    }
  }
}

function buildTransactionFields(dto: CreateTransactionDTO): {
  type: Transaction['type'];
  wallet_id: string;
  destination_wallet_id: string | null;
  category_id: string | null;
  amount: number;
  destination_amount: number | null;
  transaction_date: string;
  note: string | null;
} {
  const note = dto.note?.trim() ? dto.note.trim() : null;

  if (dto.type === 'transfer') {
    return {
      type: 'transfer',
      wallet_id: dto.wallet_id,
      destination_wallet_id: dto.destination_wallet_id,
      category_id: null,
      amount: roundMoney(dto.amount),
      destination_amount: roundMoney(dto.destination_amount),
      transaction_date: dto.transaction_date,
      note,
    };
  }

  return {
    type: dto.type,
    wallet_id: dto.wallet_id,
    destination_wallet_id: null,
    category_id: dto.category_id,
    amount: roundMoney(dto.amount),
    destination_amount: null,
    transaction_date: dto.transaction_date,
    note,
  };
}

function normalizeDemoTransaction(tx: Transaction): Transaction {
  const subscriptionId = tx.subscription_id ?? tx.subscriptionId ?? null;
  return {
    ...tx,
    subscription_id: subscriptionId,
    subscriptionId,
  };
}

export class DemoTransactionRepo implements ITransactionRepository {
  async getList(filter?: TransactionFilter): Promise<Transaction[]> {
    const db = loadDemoDatabase();
    let results = db.transactions.map(normalizeDemoTransaction);

    if (filter?.startDate) {
      results = results.filter(
        (tx) => tx.transaction_date >= filter.startDate!,
      );
    }
    if (filter?.endDate) {
      results = results.filter((tx) => tx.transaction_date <= filter.endDate!);
    }
    if (filter?.walletId) {
      results = results.filter(
        (tx) =>
          tx.wallet_id === filter.walletId ||
          tx.destination_wallet_id === filter.walletId,
      );
    }
    if (filter?.type) {
      results = results.filter((tx) => tx.type === filter.type);
    }
    if (filter?.categoryId) {
      results = results.filter((tx) => tx.category_id === filter.categoryId);
    }
    if (filter?.search?.trim()) {
      const needle = filter.search.trim().toLowerCase();
      results = results.filter((tx) =>
        (tx.note ?? '').toLowerCase().includes(needle),
      );
    }

    results.sort((a, b) => {
      const dateCmp = b.transaction_date.localeCompare(a.transaction_date);
      if (dateCmp !== 0) return dateCmp;
      return b.created_at.localeCompare(a.created_at);
    });

    if (filter?.limit && filter.limit > 0) {
      return results.slice(0, filter.limit);
    }

    return results;
  }

  async getById(id: string): Promise<Transaction | null> {
    const db = loadDemoDatabase();
    const found = db.transactions.find((tx) => tx.id === id);
    return found ? normalizeDemoTransaction(found) : null;
  }

  async create(dto: CreateTransactionDTO): Promise<Transaction> {
    const db = loadDemoDatabase();
    validateTransactionDTO(dto, db.wallets);

    const now = new Date().toISOString();
    const fields = buildTransactionFields(dto);
    const created: Transaction = {
      id: generateDemoId('tx'),
      user_id: DEMO_USER_ID,
      ...fields,
      subscription_id: null,
      subscriptionId: null,
      created_at: now,
      updated_at: now,
    };

    db.transactions.push(created);
    applyWalletBalanceEffect(db.wallets, created);
    saveDemoDatabase(db);
    return created;
  }

  async update(id: string, dto: UpdateTransactionDTO): Promise<Transaction> {
    const db = loadDemoDatabase();
    const index = db.transactions.findIndex((tx) => tx.id === id);
    if (index === -1) {
      throw new Error('Transaksi tidak ditemukan.');
    }

    validateTransactionDTO(dto, db.wallets);

    const oldTx = db.transactions[index];
    const fields = buildTransactionFields(dto);
    const updated: Transaction = {
      ...oldTx,
      ...fields,
      updated_at: new Date().toISOString(),
    };

    revertWalletBalanceEffect(db.wallets, oldTx);
    applyWalletBalanceEffect(db.wallets, updated);
    db.transactions[index] = updated;
    saveDemoDatabase(db);
    return updated;
  }

  async delete(id: string): Promise<void> {
    const db = loadDemoDatabase();
    const index = db.transactions.findIndex((tx) => tx.id === id);
    if (index === -1) return;

    const oldTx = db.transactions[index];
    revertWalletBalanceEffect(db.wallets, oldTx);
    db.transactions.splice(index, 1);
    saveDemoDatabase(db);
  }
}
