import { emitDataChanged } from '../../lib/dataEvents';
import { DEMO_USER_ID, roundMoney } from '../../lib/demoSeed';
import type {
  CreateDebtInput,
  CreateDebtPaymentInput,
  Debt,
  DebtPayment,
  DebtStatus,
  IDebtRepository,
  UpdateDebtInput,
  Wallet,
} from '../../types';
import {
  generateDemoId,
  loadDemoDatabase,
  saveDemoDatabase,
} from './DemoStorage';

function computeDebtStatus(
  totalAmount: number,
  paidAmount: number,
): DebtStatus {
  const safePaid = roundMoney(Math.max(0, paidAmount));
  const safeTotal = roundMoney(Math.max(0, totalAmount));
  if (safePaid <= 0) return 'open';
  if (safePaid >= safeTotal) return 'paid';
  return 'partial';
}

/**
 * Replikasi 100% trigger PostgreSQL untuk efek saldo dompet saat
 * pencatatan/edit/hapus baris `debts` (jika `affect_wallet = true`).
 * - Piutang (`receivable`): uang keluar dari dompet (-total_amount)
 * - Hutang (`payable`): uang masuk ke dompet (+total_amount)
 */
function adjustWalletForDebt(
  wallets: Wallet[],
  debt: Pick<Debt, 'type' | 'total_amount' | 'affect_wallet' | 'wallet_id'>,
  direction: 1 | -1,
): void {
  if (!debt.affect_wallet || !debt.wallet_id) return;
  const wallet = wallets.find((w) => w.id === debt.wallet_id);
  if (!wallet) return;

  const baseSign = debt.type === 'receivable' ? -1 : 1;
  wallet.current_balance = roundMoney(
    wallet.current_balance + baseSign * direction * debt.total_amount,
  );
}

/**
 * Replikasi 100% trigger PostgreSQL untuk efek saldo dompet saat
 * pencatatan/hapus baris `debt_payments` (jika `wallet_id IS NOT NULL`).
 * - Pelunasan Piutang (`receivable`): uang kembali masuk ke dompet (+amount)
 * - Pembayaran Hutang/PayLater (`payable`): uang keluar dari dompet (-amount)
 */
function adjustWalletForPayment(
  wallets: Wallet[],
  payment: Pick<DebtPayment, 'debt_type' | 'amount' | 'wallet_id'>,
  direction: 1 | -1,
): void {
  if (!payment.wallet_id) return;
  const wallet = wallets.find((w) => w.id === payment.wallet_id);
  if (!wallet) return;

  const baseSign = payment.debt_type === 'receivable' ? 1 : -1;
  wallet.current_balance = roundMoney(
    wallet.current_balance + baseSign * direction * payment.amount,
  );
}

export class DemoDebtRepo implements IDebtRepository {
  async listDebts(): Promise<Debt[]> {
    const db = loadDemoDatabase();
    return db.debts.slice().sort((a, b) => {
      const dateCmp = b.debt_date.localeCompare(a.debt_date);
      if (dateCmp !== 0) return dateCmp;
      return b.created_at.localeCompare(a.created_at);
    });
  }

  async listPayments(debtId?: string): Promise<DebtPayment[]> {
    const db = loadDemoDatabase();
    const filtered = debtId
      ? db.debt_payments.filter((p) => p.debt_id === debtId)
      : db.debt_payments.slice();

    return filtered.sort((a, b) => {
      const dateCmp = b.payment_date.localeCompare(a.payment_date);
      if (dateCmp !== 0) return dateCmp;
      return b.created_at.localeCompare(a.created_at);
    });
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

    const db = loadDemoDatabase();
    const affectWallet = Boolean(input.affect_wallet);
    const walletId = affectWallet ? (input.wallet_id ?? null) : null;

    if (affectWallet) {
      if (!walletId) {
        throw new Error(
          'Pilih dompet terlebih dahulu jika saldo dompet langsung terpengaruh.',
        );
      }
      const wallet = db.wallets.find((w) => w.id === walletId);
      if (!wallet) {
        throw new Error('Dompet tidak ditemukan.');
      }
      if (wallet.currency !== input.currency) {
        throw new Error(
          `Mata uang dompet (${wallet.currency}) harus sama dengan mata uang catatan (${input.currency}).`,
        );
      }
    }

    const now = new Date().toISOString();
    const created: Debt = {
      id: generateDemoId('debt'),
      user_id: DEMO_USER_ID,
      type: input.type,
      person_name: personName,
      currency: input.currency,
      total_amount: totalAmount,
      paid_amount: 0,
      status: 'open',
      wallet_id: walletId,
      affect_wallet: affectWallet,
      debt_date: input.debt_date,
      due_date: input.due_date ? input.due_date : null,
      note: input.note?.trim() ? input.note.trim() : null,
      created_at: now,
      updated_at: now,
    };

    db.debts.push(created);
    adjustWalletForDebt(db.wallets, created, 1);
    saveDemoDatabase(db);

    emitDataChanged('debts');
    emitDataChanged('wallets');

    return created;
  }

  async updateDebt(id: string, input: UpdateDebtInput): Promise<Debt> {
    const db = loadDemoDatabase();
    const index = db.debts.findIndex((d) => d.id === id);
    if (index === -1) {
      throw new Error('Catatan hutang/piutang tidak ditemukan.');
    }

    const existing = db.debts[index];
    const nextType = input.type ?? existing.type;
    const nextCurrency = input.currency ?? existing.currency;
    const nextPersonName =
      input.person_name !== undefined
        ? input.person_name.trim()
        : existing.person_name;

    if (!nextPersonName) {
      throw new Error('Nama orang atau penyedia PayLater wajib diisi.');
    }

    const nextTotalAmount =
      input.total_amount !== undefined
        ? roundMoney(Number(input.total_amount))
        : existing.total_amount;

    if (!Number.isFinite(nextTotalAmount) || nextTotalAmount <= 0) {
      throw new Error('Nominal hutang/piutang harus lebih besar dari 0.');
    }

    if (nextTotalAmount < existing.paid_amount) {
      throw new Error(
        'Nominal total tidak boleh lebih kecil dari jumlah yang sudah dibayar.',
      );
    }

    if (
      existing.paid_amount > 0 &&
      (nextType !== existing.type || nextCurrency !== existing.currency)
    ) {
      throw new Error(
        'Tipe dan mata uang tidak dapat diubah karena sudah memiliki riwayat cicilan.',
      );
    }

    const nextAffectWallet =
      input.affect_wallet !== undefined
        ? Boolean(input.affect_wallet)
        : existing.affect_wallet;

    const nextWalletId = nextAffectWallet
      ? input.wallet_id !== undefined
        ? input.wallet_id
        : existing.wallet_id
      : null;

    if (nextAffectWallet) {
      if (!nextWalletId) {
        throw new Error(
          'Pilih dompet terlebih dahulu jika saldo dompet langsung terpengaruh.',
        );
      }
      const wallet = db.wallets.find((w) => w.id === nextWalletId);
      if (!wallet) {
        throw new Error('Dompet tidak ditemukan.');
      }
      if (wallet.currency !== nextCurrency) {
        throw new Error(
          `Mata uang dompet (${wallet.currency}) harus sama dengan mata uang catatan (${nextCurrency}).`,
        );
      }
    }

    const updated: Debt = {
      ...existing,
      type: nextType,
      person_name: nextPersonName,
      currency: nextCurrency,
      total_amount: nextTotalAmount,
      status: computeDebtStatus(nextTotalAmount, existing.paid_amount),
      affect_wallet: nextAffectWallet,
      wallet_id: nextWalletId,
      debt_date: input.debt_date ?? existing.debt_date,
      due_date:
        input.due_date !== undefined
          ? input.due_date
            ? input.due_date
            : null
          : existing.due_date,
      note:
        input.note !== undefined
          ? input.note?.trim()
            ? input.note.trim()
            : null
          : existing.note,
      updated_at: new Date().toISOString(),
    };

    // Identik dengan trigger UPDATE PostgreSQL: batalkan efek lama lalu terapkan efek baru
    adjustWalletForDebt(db.wallets, existing, -1);
    adjustWalletForDebt(db.wallets, updated, 1);

    db.debts[index] = updated;
    saveDemoDatabase(db);

    emitDataChanged('debts');
    emitDataChanged('wallets');

    return updated;
  }

  async deleteDebt(id: string): Promise<void> {
    const db = loadDemoDatabase();
    const index = db.debts.findIndex((d) => d.id === id);
    if (index === -1) return;

    const oldDebt = db.debts[index];

    // 1) Batalkan efek saldo awal dari debt (jika affect_wallet = true)
    adjustWalletForDebt(db.wallets, oldDebt, -1);

    // 2) ON DELETE CASCADE pada debt_payments + trigger AFTER DELETE pada tiap pembayaran
    const childPayments = db.debt_payments.filter((p) => p.debt_id === id);
    for (const payment of childPayments) {
      adjustWalletForPayment(db.wallets, payment, -1);
    }

    db.debt_payments = db.debt_payments.filter((p) => p.debt_id !== id);
    db.debts.splice(index, 1);
    saveDemoDatabase(db);

    emitDataChanged('debts');
    emitDataChanged('wallets');
  }

  async addPayment(input: CreateDebtPaymentInput): Promise<DebtPayment> {
    const db = loadDemoDatabase();
    const debt = db.debts.find((d) => d.id === input.debt_id);
    if (!debt) {
      throw new Error('Catatan hutang/piutang tidak ditemukan.');
    }

    const amount = roundMoney(Number(input.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Nominal pembayaran harus lebih besar dari 0.');
    }

    const remaining = roundMoney(debt.total_amount - debt.paid_amount);
    if (remaining <= 0) {
      throw new Error('Catatan hutang/piutang ini sudah lunas.');
    }
    if (amount > remaining) {
      throw new Error('Nominal pembayaran tidak boleh melebihi sisa tagihan.');
    }

    const walletId = input.wallet_id ? input.wallet_id : null;
    if (walletId) {
      const wallet = db.wallets.find((w) => w.id === walletId);
      if (!wallet) {
        throw new Error('Dompet pembayaran tidak ditemukan.');
      }
      if (wallet.currency !== debt.currency) {
        throw new Error(
          `Mata uang dompet (${wallet.currency}) harus sama dengan mata uang catatan (${debt.currency}).`,
        );
      }
    }

    const now = new Date().toISOString();
    const created: DebtPayment = {
      id: generateDemoId('debt-pay'),
      user_id: DEMO_USER_ID,
      debt_id: debt.id,
      debt_type: debt.type,
      wallet_id: walletId,
      amount,
      payment_date: input.payment_date,
      note: input.note?.trim() ? input.note.trim() : null,
      created_at: now,
    };

    db.debt_payments.push(created);

    // 1) Sinkronkan saldo dompet
    adjustWalletForPayment(db.wallets, created, 1);

    // 2) Hitung ulang paid_amount & status di induk debts (identik dengan trigger SQL)
    const totalPaid = roundMoney(
      db.debt_payments
        .filter((p) => p.debt_id === debt.id)
        .reduce((sum, p) => sum + p.amount, 0),
    );
    debt.paid_amount = totalPaid;
    debt.status = computeDebtStatus(debt.total_amount, totalPaid);
    debt.updated_at = now;

    saveDemoDatabase(db);

    emitDataChanged('debts');
    emitDataChanged('wallets');

    return created;
  }

  async deletePayment(id: string): Promise<void> {
    const db = loadDemoDatabase();
    const index = db.debt_payments.findIndex((p) => p.id === id);
    if (index === -1) return;

    const oldPayment = db.debt_payments[index];

    // 1) Batalkan efek saldo dompet dari pembayaran ini
    adjustWalletForPayment(db.wallets, oldPayment, -1);

    // 2) Hapus baris pembayaran
    db.debt_payments.splice(index, 1);

    // 3) Hitung ulang paid_amount & status di induk debts
    const debt = db.debts.find((d) => d.id === oldPayment.debt_id);
    if (debt) {
      const totalPaid = roundMoney(
        db.debt_payments
          .filter((p) => p.debt_id === debt.id)
          .reduce((sum, p) => sum + p.amount, 0),
      );
      debt.paid_amount = totalPaid;
      debt.status = computeDebtStatus(debt.total_amount, totalPaid);
      debt.updated_at = new Date().toISOString();
    }

    saveDemoDatabase(db);

    emitDataChanged('debts');
    emitDataChanged('wallets');
  }
}
