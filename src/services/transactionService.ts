import {
  convertToIDR,
  DEFAULT_USD_TO_IDR_RATE,
  roundMoney,
} from '../lib/currency';
import { emitDataChanged } from '../lib/dataEvents';
import { recordTransactionCheckin } from './gamificationService';
import type {
  AnalyticsCurrencyFilter,
  CalendarDaySummary,
  Category,
  CreateTransactionDTO,
  DailyCheckin,
  GamificationActionResult,
  INarauangRepository,
  Transaction,
  TransactionFilter,
  TransactionWithRelations,
  UpdateTransactionDTO,
  Wallet,
} from '../types';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validasi dan normalisasi payload transaksi agar 100% selaras dengan
 * constraint PostgreSQL `chk_transaction_type_fields` dan aturan bisnis Narauang.
 */
export function validateAndNormalizeTransactionDTO(
  dto: CreateTransactionDTO,
  wallets: Wallet[],
): CreateTransactionDTO {
  const amount = roundMoney(Number(dto.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Nominal transaksi harus lebih besar dari 0.');
  }

  if (!ISO_DATE_REGEX.test(dto.transaction_date)) {
    throw new Error('Format tanggal transaksi tidak valid (YYYY-MM-DD).');
  }

  const sourceWallet = wallets.find((w) => w.id === dto.wallet_id);
  if (!sourceWallet) {
    throw new Error('Dompet asal tidak ditemukan.');
  }

  const normalizedNote = dto.note?.trim() ? dto.note.trim() : null;

  if (dto.type === 'transfer') {
    if (!dto.destination_wallet_id) {
      throw new Error('Pilih dompet tujuan untuk transaksi transfer.');
    }
    if (dto.destination_wallet_id === dto.wallet_id) {
      throw new Error('Dompet tujuan tidak boleh sama dengan dompet asal.');
    }

    const destWallet = wallets.find((w) => w.id === dto.destination_wallet_id);
    if (!destWallet) {
      throw new Error('Dompet tujuan tidak ditemukan.');
    }

    const isSameCurrency = sourceWallet.currency === destWallet.currency;
    const destinationAmount = isSameCurrency
      ? amount
      : roundMoney(Number(dto.destination_amount));

    if (!Number.isFinite(destinationAmount) || destinationAmount <= 0) {
      throw new Error(
        'Nominal masuk ke dompet tujuan harus lebih besar dari 0.',
      );
    }

    return {
      type: 'transfer',
      wallet_id: dto.wallet_id,
      destination_wallet_id: dto.destination_wallet_id,
      amount,
      destination_amount: destinationAmount,
      transaction_date: dto.transaction_date,
      note: normalizedNote,
    };
  }

  return {
    type: dto.type,
    wallet_id: dto.wallet_id,
    category_id: dto.category_id || null,
    amount,
    transaction_date: dto.transaction_date,
    note: normalizedNote,
  };
}

/**
 * Menggabungkan transaksi mentah dengan objek relasi dompet asal, dompet tujuan,
 * kategori, dan kategori induknya untuk kebutuhan tampilan UI.
 */
export function enrichTransactions(
  transactions: Transaction[],
  wallets: Wallet[],
  categories: Category[],
): TransactionWithRelations[] {
  const walletMap = new Map<string, Wallet>();
  for (const wallet of wallets) {
    walletMap.set(wallet.id, wallet);
  }

  const categoryMap = new Map<string, Category>();
  for (const category of categories) {
    categoryMap.set(category.id, category);
  }

  return transactions.map((tx) => {
    const wallet = walletMap.get(tx.wallet_id);
    const destination_wallet = tx.destination_wallet_id
      ? (walletMap.get(tx.destination_wallet_id) ?? null)
      : null;
    const category = tx.category_id
      ? (categoryMap.get(tx.category_id) ?? null)
      : null;
    const parent_category = category?.parent_id
      ? (categoryMap.get(category.parent_id) ?? null)
      : null;

    return {
      ...tx,
      wallet,
      destination_wallet,
      category,
      parent_category,
    };
  });
}

export interface TransactionsWithContextResult {
  items: TransactionWithRelations[];
  wallets: Wallet[];
  categories: Category[];
}

export async function fetchTransactionsWithRelations(
  repository: INarauangRepository,
  filter?: TransactionFilter,
): Promise<TransactionsWithContextResult> {
  const [rawTransactions, wallets, categories] = await Promise.all([
    repository.transactions.getList(filter),
    repository.wallets.getAll(true),
    repository.categories.getAll(),
  ]);

  const items = enrichTransactions(rawTransactions, wallets, categories);
  return { items, wallets, categories };
}

export interface CreateTransactionWithGamificationResult {
  transaction: Transaction;
  gamification: GamificationActionResult | null;
}

export async function createTransactionWithGamification(
  repository: INarauangRepository,
  dto: CreateTransactionDTO,
): Promise<CreateTransactionWithGamificationResult> {
  const wallets = await repository.wallets.getAll(true);
  const validated = validateAndNormalizeTransactionDTO(dto, wallets);
  const created = await repository.transactions.create(validated);

  let gamification: GamificationActionResult | null = null;
  // Otomatis catat check-in harian & evaluasi streak/XP/badge (Opsi A — Service Layer)
  try {
    gamification = await recordTransactionCheckin(repository);
    emitDataChanged('gamification');
  } catch {
    // Jangan batalkan transaksi yang sudah tersimpan jika evaluasi gamifikasi mengalami kendala jaringan
  }

  return { transaction: created, gamification };
}

export async function createTransaction(
  repository: INarauangRepository,
  dto: CreateTransactionDTO,
): Promise<Transaction> {
  const { transaction } = await createTransactionWithGamification(
    repository,
    dto,
  );
  return transaction;
}

export async function updateTransaction(
  repository: INarauangRepository,
  id: string,
  dto: UpdateTransactionDTO,
): Promise<Transaction> {
  const wallets = await repository.wallets.getAll(true);
  const validated = validateAndNormalizeTransactionDTO(dto, wallets);
  return repository.transactions.update(id, validated);
}

export async function deleteTransaction(
  repository: INarauangRepository,
  id: string,
): Promise<void> {
  return repository.transactions.delete(id);
}

/**
 * Memfilter transaksi sesuai mode mata uang kalender/analitik agar IDR & USD
 * tidak pernah tercampur secara mentah.
 */
export function filterTransactionsByCurrency(
  transactions: TransactionWithRelations[],
  currencyFilter: AnalyticsCurrencyFilter,
): TransactionWithRelations[] {
  if (currencyFilter === 'COMBINED_IDR') {
    return transactions;
  }

  return transactions.filter((tx) => {
    const sourceMatch = tx.wallet?.currency === currencyFilter;
    const destMatch =
      tx.type === 'transfer' &&
      tx.destination_wallet?.currency === currencyFilter;
    return sourceMatch || destMatch;
  });
}

export interface BuildCalendarSummariesParams {
  transactions: TransactionWithRelations[];
  checkins: DailyCheckin[];
  currencyFilter: AnalyticsCurrencyFilter;
  usdToIdrRate?: number;
}

/**
 * Membangun peta ringkasan arus kas harian per 'YYYY-MM-DD' dengan isolasi
 * mata uang ketat (IDR | USD | Gabungan ke IDR memakai usd_to_idr_rate).
 */
export function buildCalendarDaySummaries({
  transactions,
  checkins,
  currencyFilter,
  usdToIdrRate = DEFAULT_USD_TO_IDR_RATE,
}: BuildCalendarSummariesParams): Map<string, CalendarDaySummary> {
  const summaryMap = new Map<string, CalendarDaySummary>();

  const ensureDay = (date: string): CalendarDaySummary => {
    let existing = summaryMap.get(date);
    if (!existing) {
      existing = {
        date,
        income: 0,
        expense: 0,
        net: 0,
        transactionCount: 0,
        isNoSpendDay: false,
      };
      summaryMap.set(date, existing);
    }
    return existing;
  };

  for (const checkin of checkins) {
    if (checkin.source === 'no_spend_day') {
      const day = ensureDay(checkin.checkin_date);
      day.isNoSpendDay = true;
    }
  }

  const relevantTxs = filterTransactionsByCurrency(
    transactions,
    currencyFilter,
  );

  for (const tx of relevantTxs) {
    const day = ensureDay(tx.transaction_date);
    day.transactionCount += 1;

    // Transfer adalah pemindahan antar dompet pribadi, bukan pemasukan/pengeluaran
    if (tx.type === 'transfer') {
      continue;
    }

    const txCurrency = tx.wallet?.currency ?? 'IDR';
    const normalizedAmount =
      currencyFilter === 'COMBINED_IDR'
        ? convertToIDR(tx.amount, txCurrency, usdToIdrRate)
        : tx.amount;

    if (tx.type === 'income') {
      day.income = roundMoney(day.income + normalizedAmount);
    } else if (tx.type === 'expense') {
      day.expense = roundMoney(day.expense + normalizedAmount);
    }

    day.net = roundMoney(day.income - day.expense);
  }

  return summaryMap;
}
