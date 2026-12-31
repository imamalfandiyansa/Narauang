import { DEFAULT_USD_TO_IDR_RATE } from './currency';
import { addDays, getTodayDateString } from './date';
import {
  DEFAULT_HOME_WIDGETS,
  type BadgeDefinition,
  type Category,
  type DailyCheckin,
  type Debt,
  type DebtPayment,
  type GamificationProfile,
  type Subscription,
  type Transaction,
  type UserBadge,
  type UserPreferences,
  type Wallet,
} from '../types';

export const DEMO_USER_ID = 'demo-user-local';

export interface DemoDatabaseState {
  version: 1;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  debts: Debt[];
  debt_payments: DebtPayment[];
  subscriptions: Subscription[];
  preferences: UserPreferences;
  gamificationProfile: GamificationProfile;
  dailyCheckins: DailyCheckin[];
  badgeDefinitions: BadgeDefinition[];
  userBadges: UserBadge[];
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export const DEFAULT_BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    code: 'first_tx',
    name: 'Langkah Pertama',
    description: 'Mencatat transaksi pertamamu di Narauang.',
    category: 'discipline',
    icon: 'sparkles',
    xp_reward: 30,
    sort_order: 1,
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    code: 'streak_3',
    name: '3 Hari Konsisten',
    description: 'Menjaga streak check-in selama 3 hari berturut-turut.',
    category: 'consistency',
    icon: 'flame',
    xp_reward: 50,
    sort_order: 2,
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    code: 'streak_7',
    name: 'Pejuang Mingguan',
    description: 'Menjaga streak check-in selama 7 hari berturut-turut.',
    category: 'consistency',
    icon: 'award',
    xp_reward: 100,
    sort_order: 3,
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    code: 'streak_30',
    name: 'Master Disiplin',
    description: 'Menjaga streak check-in selama 30 hari berturut-turut.',
    category: 'consistency',
    icon: 'trophy',
    xp_reward: 300,
    sort_order: 4,
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    code: 'no_spend_5',
    name: 'Rem Pengeluaran',
    description: 'Berhasil mencatat 5 kali No-Spend Day.',
    category: 'discipline',
    icon: 'shield-check',
    xp_reward: 100,
    sort_order: 5,
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    code: 'first_usd_tx',
    name: 'Warga Global',
    description: 'Mencatat transaksi pertama menggunakan dompet USD.',
    category: 'discipline',
    icon: 'globe',
    xp_reward: 75,
    sort_order: 6,
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    code: 'home_customizer',
    name: 'Arsitek Dashboard',
    description: 'Pertama kali mengubah susunan atau visibilitas widget Home.',
    category: 'exploration',
    icon: 'layout-dashboard',
    xp_reward: 50,
    sort_order: 7,
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    code: 'wallet_collector',
    name: 'Diversifikasi Dompet',
    description: 'Memiliki minimal 4 dompet aktif untuk memisahkan pos dana.',
    category: 'exploration',
    icon: 'wallet-cards',
    xp_reward: 75,
    sort_order: 8,
    created_at: '2026-01-01T00:00:00.000Z',
  },
];

function applySeedTransactionToWallets(
  wallets: Wallet[],
  tx: Transaction,
): void {
  const sourceWallet = wallets.find((w) => w.id === tx.wallet_id);
  if (!sourceWallet) return;

  if (tx.type === 'income') {
    sourceWallet.current_balance = roundMoney(
      sourceWallet.current_balance + tx.amount,
    );
  } else if (tx.type === 'expense') {
    sourceWallet.current_balance = roundMoney(
      sourceWallet.current_balance - tx.amount,
    );
  } else if (tx.type === 'transfer') {
    sourceWallet.current_balance = roundMoney(
      sourceWallet.current_balance - tx.amount,
    );
    const destWallet = wallets.find((w) => w.id === tx.destination_wallet_id);
    if (destWallet && tx.destination_amount !== null) {
      destWallet.current_balance = roundMoney(
        destWallet.current_balance + tx.destination_amount,
      );
    }
  }
}

function createDefaultDemoCategories(nowIso: string): Category[] {
  const makeCat = (
    id: string,
    parent_id: string | null,
    name: string,
    type: 'income' | 'expense',
    icon: string,
    color: string,
  ): Category => ({
    id,
    user_id: DEMO_USER_ID,
    parent_id,
    name,
    type,
    icon,
    color,
    is_default: true,
    created_at: nowIso,
    updated_at: nowIso,
  });

  return [
    // [1] Makanan & Minuman
    makeCat('cat-food', null, 'Makanan & Minuman', 'expense', 'utensils', '#F97316'),
    makeCat('cat-food-daily', 'cat-food', 'Makan Harian', 'expense', 'soup', '#F97316'),
    makeCat('cat-food-coffee', 'cat-food', 'Kopi & Jajan', 'expense', 'coffee', '#F97316'),
    makeCat('cat-food-groceries', 'cat-food', 'Belanja Bahan', 'expense', 'shopping-cart', '#F97316'),

    // [2] Transportasi
    makeCat('cat-transport', null, 'Transportasi', 'expense', 'car', '#0EA5E9'),
    makeCat('cat-transport-fuel', 'cat-transport', 'BBM / Bensin', 'expense', 'fuel', '#0EA5E9'),
    makeCat('cat-transport-parking', 'cat-transport', 'Parkir & Tol', 'expense', 'circle-parking', '#0EA5E9'),
    makeCat('cat-transport-service', 'cat-transport', 'Servis & Perawatan', 'expense', 'wrench', '#0EA5E9'),
    makeCat('cat-transport-public', 'cat-transport', 'Ojek / Umum', 'expense', 'bus', '#0EA5E9'),

    // [3] Pendidikan & Kuliah
    makeCat('cat-edu', null, 'Pendidikan & Kuliah', 'expense', 'graduation-cap', '#6366F1'),
    makeCat('cat-edu-books', 'cat-edu', 'Buku & Fotokopi', 'expense', 'book-open', '#6366F1'),
    makeCat('cat-edu-courses', 'cat-edu', 'Kursus & Sertifikasi', 'expense', 'laptop', '#6366F1'),
    makeCat('cat-edu-stationery', 'cat-edu', 'Alat Tulis', 'expense', 'pencil', '#6366F1'),

    // [4] Tagihan & Utilitas
    makeCat('cat-bills', null, 'Tagihan & Utilitas', 'expense', 'receipt', '#EAB308'),
    makeCat('cat-bills-internet', 'cat-bills', 'Pulsa & Internet', 'expense', 'wifi', '#EAB308'),
    makeCat('cat-bills-electric', 'cat-bills', 'Listrik & Air', 'expense', 'zap', '#EAB308'),
    makeCat('cat-bills-subs', 'cat-bills', 'Langganan Digital', 'expense', 'repeat', '#EAB308'),

    // [5] Kebutuhan Pribadi
    makeCat('cat-personal', null, 'Kebutuhan Pribadi', 'expense', 'user', '#EC4899'),
    makeCat('cat-personal-care', 'cat-personal', 'Perawatan Diri', 'expense', 'sparkles', '#EC4899'),
    makeCat('cat-personal-clothes', 'cat-personal', 'Pakaian', 'expense', 'shirt', '#EC4899'),
    makeCat('cat-personal-laundry', 'cat-personal', 'Laundry', 'expense', 'washing-machine', '#EC4899'),

    // [6] Kesehatan
    makeCat('cat-health', null, 'Kesehatan', 'expense', 'heart-pulse', '#EF4444'),
    makeCat('cat-health-meds', 'cat-health', 'Obat & Vitamin', 'expense', 'pill', '#EF4444'),
    makeCat('cat-health-clinic', 'cat-health', 'Dokter & Klinik', 'expense', 'stethoscope', '#EF4444'),

    // [7] Hiburan
    makeCat('cat-fun', null, 'Hiburan', 'expense', 'gamepad-2', '#A855F7'),
    makeCat('cat-fun-games', 'cat-fun', 'Game & Hobi', 'expense', 'joystick', '#A855F7'),
    makeCat('cat-fun-hangout', 'cat-fun', 'Nongkrong & Wisata', 'expense', 'compass', '#A855F7'),

    // [8] Investasi & Tabungan
    makeCat('cat-invest', null, 'Investasi & Tabungan', 'expense', 'piggy-bank', '#14B8A6'),
    makeCat('cat-invest-emergency', 'cat-invest', 'Dana Darurat', 'expense', 'shield', '#14B8A6'),
    makeCat('cat-invest-stocks', 'cat-invest', 'Saham / Reksa Dana', 'expense', 'candlestick-chart', '#14B8A6'),

    // [9] Pemasukan & Gaji
    makeCat('cat-income', null, 'Pemasukan & Gaji', 'income', 'banknote', '#22C55E'),
    makeCat('cat-income-salary', 'cat-income', 'Gaji / Part-time', 'income', 'briefcase', '#22C55E'),
    makeCat('cat-income-allowance', 'cat-income', 'Uang Saku / Beasiswa', 'income', 'wallet', '#22C55E'),
    makeCat('cat-income-freelance', 'cat-income', 'Freelance / Proyek', 'income', 'code-2', '#22C55E'),
    makeCat('cat-income-dividend', 'cat-income', 'Dividen / Return', 'income', 'trending-up', '#22C55E'),

    // [10] Lainnya
    makeCat('cat-other-expense', null, 'Lainnya', 'expense', 'ellipsis', '#64748B'),
    makeCat('cat-other-income', null, 'Pemasukan Lainnya', 'income', 'plus-circle', '#64748B'),
  ];
}

/**
 * Kondisi akun bersih (selaras dengan RPC `reset_my_account_data` di Supabase):
 * 3 dompet default bersaldo 0 + 10 kategori bawaan, 0 transaksi, 0 check-in, Level 1 / 0 XP.
 */
export function createCleanDemoAccountData(): DemoDatabaseState {
  const nowIso = new Date().toISOString();

  const wallets: Wallet[] = [
    {
      id: 'demo-wallet-cash',
      user_id: DEMO_USER_ID,
      name: 'Cash',
      currency: 'IDR',
      type: 'cash',
      icon: 'banknote',
      color: '#10B981',
      initial_balance: 0,
      current_balance: 0,
      is_archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-wallet-bank',
      user_id: DEMO_USER_ID,
      name: 'Bank / E-Wallet',
      currency: 'IDR',
      type: 'bank',
      icon: 'landmark',
      color: '#3B82F6',
      initial_balance: 0,
      current_balance: 0,
      is_archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-wallet-usd',
      user_id: DEMO_USER_ID,
      name: 'Investasi USD',
      currency: 'USD',
      type: 'investment',
      icon: 'trending-up',
      color: '#8B5CF6',
      initial_balance: 0,
      current_balance: 0,
      is_archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const preferences: UserPreferences = {
    user_id: DEMO_USER_ID,
    theme: 'light',
    usd_to_idr_rate: DEFAULT_USD_TO_IDR_RATE,
    show_combined_balance: false,
    has_customized_home: false,
    home_widgets: DEFAULT_HOME_WIDGETS.map((w) => ({ ...w })),
    created_at: nowIso,
    updated_at: nowIso,
  };

  const gamificationProfile: GamificationProfile = {
    user_id: DEMO_USER_ID,
    xp: 0,
    level: 1,
    current_streak: 0,
    longest_streak: 0,
    last_checkin_date: null,
    total_no_spend_days: 0,
    streak_freezes_available: 0,
    created_at: nowIso,
    updated_at: nowIso,
  };

  return {
    version: 1,
    wallets,
    categories: createDefaultDemoCategories(nowIso),
    transactions: [],
    debts: [],
    debt_payments: [],
    subscriptions: [],
    preferences,
    gamificationProfile,
    dailyCheckins: [],
    badgeDefinitions: DEFAULT_BADGE_DEFINITIONS.map((b) => ({ ...b })),
    userBadges: [],
  };
}

export function createDefaultDemoSubscriptions(
  today: string = getTodayDateString(),
  nowIso: string = new Date().toISOString(),
  wallets?: Wallet[],
  categories?: Category[],
): Subscription[] {
  const idrWalletId =
    wallets?.find((w) => w.id === 'demo-wallet-bank' && !w.is_archived)?.id ??
    wallets?.find((w) => w.currency === 'IDR' && !w.is_archived)?.id ??
    null;

  const usdWalletId =
    wallets?.find((w) => w.id === 'demo-wallet-usd' && !w.is_archived)?.id ??
    wallets?.find((w) => w.currency === 'USD' && !w.is_archived)?.id ??
    null;

  const subsCategoryId =
    categories?.find((c) => c.id === 'cat-bills-subs')?.id ??
    categories?.find(
      (c) =>
        c.type === 'expense' &&
        c.name.trim().toLowerCase() === 'langganan digital',
    )?.id ??
    null;

  return [
    {
      id: 'demo-sub-1',
      user_id: DEMO_USER_ID,
      name: 'Spotify Premium',
      currency: 'IDR',
      amount: 54_990,
      billing_cycle: 'monthly',
      next_billing_date: addDays(today, 2),
      wallet_id: idrWalletId,
      category_id: subsCategoryId,
      reminder_days_before: 3,
      status: 'active',
      note: 'Paket Individual bulanan',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-sub-2',
      user_id: DEMO_USER_ID,
      name: 'ChatGPT Plus',
      currency: 'USD',
      amount: 20,
      billing_cycle: 'monthly',
      next_billing_date: addDays(today, 5),
      wallet_id: usdWalletId,
      category_id: subsCategoryId,
      reminder_days_before: 3,
      status: 'active',
      note: 'Asisten AI untuk produktivitas harian',
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];
}

export function createDemoSeedData(): DemoDatabaseState {
  const nowIso = new Date().toISOString();
  const today = getTodayDateString();

  // 1. Dompet awal (Dual-Currency IDR & USD)
  const wallets: Wallet[] = [
    {
      id: 'demo-wallet-cash',
      user_id: DEMO_USER_ID,
      name: 'Cash',
      currency: 'IDR',
      type: 'cash',
      icon: 'banknote',
      color: '#10B981',
      initial_balance: 1_250_000,
      current_balance: 1_250_000,
      is_archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-wallet-bank',
      user_id: DEMO_USER_ID,
      name: 'Bank / E-Wallet',
      currency: 'IDR',
      type: 'bank',
      icon: 'landmark',
      color: '#3B82F6',
      initial_balance: 4_800_000,
      current_balance: 4_800_000,
      is_archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-wallet-usd',
      user_id: DEMO_USER_ID,
      name: 'Investasi USD',
      currency: 'USD',
      type: 'investment',
      icon: 'trending-up',
      color: '#8B5CF6',
      initial_balance: 250,
      current_balance: 250,
      is_archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  // 2. Kategori Induk & Sub-Kategori Bawaan (selaras dengan docs/DATABASE.sql)
  const categories: Category[] = createDefaultDemoCategories(nowIso);

  // 3. 25 Transaksi realistis 30 hari terakhir (termasuk transfer IDR -> USD)
  type SeedTxInput =
    | {
        id: string;
        type: 'income' | 'expense';
        wallet_id: string;
        category_id: string;
        amount: number;
        daysAgo: number;
        note: string;
      }
    | {
        id: string;
        type: 'transfer';
        wallet_id: string;
        destination_wallet_id: string;
        amount: number;
        destination_amount: number;
        daysAgo: number;
        note: string;
      };

  const seedInputs: SeedTxInput[] = [
    {
      id: 'demo-tx-01',
      type: 'income',
      wallet_id: 'demo-wallet-bank',
      category_id: 'cat-income-salary',
      amount: 7_500_000,
      daysAgo: 28,
      note: 'Gaji bulanan',
    },
    {
      id: 'demo-tx-02',
      type: 'expense',
      wallet_id: 'demo-wallet-bank',
      category_id: 'cat-bills-internet',
      amount: 275_000,
      daysAgo: 27,
      note: 'Tagihan internet rumah & paket data',
    },
    {
      id: 'demo-tx-03',
      type: 'expense',
      wallet_id: 'demo-wallet-bank',
      category_id: 'cat-bills-electric',
      amount: 320_000,
      daysAgo: 26,
      note: 'Token listrik bulanan',
    },
    {
      id: 'demo-tx-04',
      type: 'expense',
      wallet_id: 'demo-wallet-cash',
      category_id: 'cat-food-daily',
      amount: 45_000,
      daysAgo: 25,
      note: 'Makan siang warteg & minum',
    },
    {
      id: 'demo-tx-05',
      type: 'expense',
      wallet_id: 'demo-wallet-bank',
      category_id: 'cat-food-groceries',
      amount: 340_000,
      daysAgo: 24,
      note: 'Belanja bahan dapur mingguan',
    },
    {
      id: 'demo-tx-06',
      type: 'expense',
      wallet_id: 'demo-wallet-cash',
      category_id: 'cat-transport-fuel',
      amount: 120_000,
      daysAgo: 23,
      note: 'Isi bensin penuh',
    },
    {
      id: 'demo-tx-07',
      type: 'expense',
      wallet_id: 'demo-wallet-bank',
      category_id: 'cat-edu-courses',
      amount: 249_000,
      daysAgo: 21,
      note: 'Kursus online TypeScript & arsitektur',
    },
    {
      id: 'demo-tx-08',
      type: 'expense',
      wallet_id: 'demo-wallet-cash',
      category_id: 'cat-food-coffee',
      amount: 38_000,
      daysAgo: 20,
      note: 'Es kopi susu sore',
    },
    {
      id: 'demo-tx-09',
      type: 'transfer',
      wallet_id: 'demo-wallet-bank',
      destination_wallet_id: 'demo-wallet-cash',
      amount: 500_000,
      destination_amount: 500_000,
      daysAgo: 19,
      note: 'Tarik tunai ATM untuk kas harian',
    },
    {
      id: 'demo-tx-10',
      type: 'expense',
      wallet_id: 'demo-wallet-cash',
      category_id: 'cat-personal-laundry',
      amount: 42_000,
      daysAgo: 18,
      note: 'Laundry kiloan mingguan',
    },
    {
      id: 'demo-tx-11',
      type: 'income',
      wallet_id: 'demo-wallet-bank',
      category_id: 'cat-income-freelance',
      amount: 2_200_000,
      daysAgo: 16,
      note: 'Proyek landing page klien',
    },
    {
      id: 'demo-tx-12',
      type: 'transfer',
      wallet_id: 'demo-wallet-bank',
      destination_wallet_id: 'demo-wallet-usd',
      amount: 1_600_000,
      destination_amount: 100,
      daysAgo: 15,
      note: 'Top up investasi saham US (kurs Rp 16.000)',
    },
    {
      id: 'demo-tx-13',
      type: 'expense',
      wallet_id: 'demo-wallet-usd',
      category_id: 'cat-bills-subs',
      amount: 12.5,
      daysAgo: 14,
      note: 'Langganan cloud & domain tahunan (pro-rata)',
    },
    {
      id: 'demo-tx-14',
      type: 'expense',
      wallet_id: 'demo-wallet-cash',
      category_id: 'cat-food-daily',
      amount: 62_000,
      daysAgo: 13,
      note: 'Makan malam ayam bakar',
    },
    {
      id: 'demo-tx-15',
      type: 'expense',
      wallet_id: 'demo-wallet-bank',
      category_id: 'cat-health-meds',
      amount: 95_000,
      daysAgo: 11,
      note: 'Vitamin C & D3 di apotek',
    },
    {
      id: 'demo-tx-16',
      type: 'expense',
      wallet_id: 'demo-wallet-bank',
      category_id: 'cat-fun-hangout',
      amount: 165_000,
      daysAgo: 10,
      note: 'Nonton bioskop & makan akhir pekan',
    },
    {
      id: 'demo-tx-17',
      type: 'income',
      wallet_id: 'demo-wallet-usd',
      category_id: 'cat-income-dividend',
      amount: 18.75,
      daysAgo: 9,
      note: 'Dividen ETF kuartalan',
    },
    {
      id: 'demo-tx-18',
      type: 'expense',
      wallet_id: 'demo-wallet-cash',
      category_id: 'cat-transport-public',
      amount: 34_000,
      daysAgo: 8,
      note: 'Ojek online pulang pergi',
    },
    {
      id: 'demo-tx-19',
      type: 'expense',
      wallet_id: 'demo-wallet-bank',
      category_id: 'cat-food-groceries',
      amount: 285_000,
      daysAgo: 7,
      note: 'Belanja buah, sayur, dan susu',
    },
    {
      id: 'demo-tx-20',
      type: 'expense',
      wallet_id: 'demo-wallet-cash',
      category_id: 'cat-food-coffee',
      amount: 28_000,
      daysAgo: 6,
      note: 'Kopi hitam & roti panggang',
    },
    {
      id: 'demo-tx-21',
      type: 'expense',
      wallet_id: 'demo-wallet-bank',
      category_id: 'cat-personal-care',
      amount: 110_000,
      daysAgo: 5,
      note: 'Potong rambut & kebutuhan mandi',
    },
    {
      id: 'demo-tx-22',
      type: 'expense',
      wallet_id: 'demo-wallet-cash',
      category_id: 'cat-transport-fuel',
      amount: 100_000,
      daysAgo: 4,
      note: 'BBM motor mingguan',
    },
    {
      id: 'demo-tx-23',
      type: 'expense',
      wallet_id: 'demo-wallet-bank',
      category_id: 'cat-food-daily',
      amount: 55_000,
      daysAgo: 2,
      note: 'Makan siang nasi padang',
    },
    {
      id: 'demo-tx-24',
      type: 'expense',
      wallet_id: 'demo-wallet-cash',
      category_id: 'cat-food-coffee',
      amount: 32_000,
      daysAgo: 1,
      note: 'Matcha latte sore',
    },
    {
      id: 'demo-tx-25',
      type: 'expense',
      wallet_id: 'demo-wallet-cash',
      category_id: 'cat-food-daily',
      amount: 48_000,
      daysAgo: 1,
      note: 'Sarapan & makan siang kemarin',
    },
  ];

  const transactions: Transaction[] = seedInputs.map((item, idx) => {
    const txDate = addDays(today, -item.daysAgo);
    const createdAt = new Date(
      Date.now() - item.daysAgo * 86_400_000 + idx * 60_000,
    ).toISOString();

    if (item.type === 'transfer') {
      return {
        id: item.id,
        user_id: DEMO_USER_ID,
        type: 'transfer',
        wallet_id: item.wallet_id,
        destination_wallet_id: item.destination_wallet_id,
        category_id: null,
        amount: item.amount,
        destination_amount: item.destination_amount,
        transaction_date: txDate,
        note: item.note,
        created_at: createdAt,
        updated_at: createdAt,
      };
    }

    return {
      id: item.id,
      user_id: DEMO_USER_ID,
      type: item.type,
      wallet_id: item.wallet_id,
      destination_wallet_id: null,
      category_id: item.category_id,
      amount: item.amount,
      destination_amount: null,
      transaction_date: txDate,
      note: item.note,
      created_at: createdAt,
      updated_at: createdAt,
    };
  });

  // Hitung current_balance dompet secara deterministik berdasarkan initial_balance + seluruh transaksi
  for (const tx of transactions) {
    applySeedTransactionToWallets(wallets, tx);
  }

  // 3b. 2 Data contoh realistis Hutang & Piutang (1 Piutang dicicil sebagian + 1 tagihan PayLater)
  const debts: Debt[] = [
    {
      id: 'demo-debt-1',
      user_id: DEMO_USER_ID,
      type: 'receivable',
      person_name: 'Budi Santoso',
      currency: 'IDR',
      total_amount: 500_000,
      paid_amount: 200_000,
      status: 'partial',
      wallet_id: 'demo-wallet-bank',
      affect_wallet: true,
      debt_date: addDays(today, -6),
      due_date: addDays(today, 4),
      note: 'Talangan tiket konser & makan bareng',
      created_at: new Date(Date.now() - 6 * 86_400_000).toISOString(),
      updated_at: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    },
    {
      id: 'demo-debt-2',
      user_id: DEMO_USER_ID,
      type: 'payable',
      person_name: 'SPayLater',
      currency: 'IDR',
      total_amount: 450_000,
      paid_amount: 0,
      status: 'open',
      wallet_id: null,
      affect_wallet: false,
      debt_date: addDays(today, -3),
      due_date: addDays(today, 2),
      note: 'Belanja perlengkapan kerja & kabel USB-C',
      created_at: new Date(Date.now() - 3 * 86_400_000).toISOString(),
      updated_at: new Date(Date.now() - 3 * 86_400_000).toISOString(),
    },
  ];

  const debt_payments: DebtPayment[] = [
    {
      id: 'demo-debt-pay-1',
      user_id: DEMO_USER_ID,
      debt_id: 'demo-debt-1',
      debt_type: 'receivable',
      wallet_id: 'demo-wallet-bank',
      amount: 200_000,
      payment_date: addDays(today, -2),
      note: 'Cicilan pertama via transfer bank',
      created_at: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    },
  ];

  // Terapkan efek saldo dompet dari seed debts & debt_payments agar 100% sinkron dengan trigger SQL
  for (const debt of debts) {
    if (debt.affect_wallet && debt.wallet_id) {
      const targetWallet = wallets.find((w) => w.id === debt.wallet_id);
      if (targetWallet) {
        const sign = debt.type === 'receivable' ? -1 : 1;
        targetWallet.current_balance = roundMoney(
          targetWallet.current_balance + sign * debt.total_amount,
        );
      }
    }
  }
  for (const payment of debt_payments) {
    if (payment.wallet_id) {
      const targetWallet = wallets.find((w) => w.id === payment.wallet_id);
      if (targetWallet) {
        const sign = payment.debt_type === 'receivable' ? 1 : -1;
        targetWallet.current_balance = roundMoney(
          targetWallet.current_balance + sign * payment.amount,
        );
      }
    }
  }

  // 4. Preferensi pengguna default
  const preferences: UserPreferences = {
    user_id: DEMO_USER_ID,
    theme: 'light',
    usd_to_idr_rate: DEFAULT_USD_TO_IDR_RATE,
    show_combined_balance: false,
    has_customized_home: false,
    home_widgets: DEFAULT_HOME_WIDGETS.map((w) => ({ ...w })),
    created_at: nowIso,
    updated_at: nowIso,
  };

  // 5. Data Gamifikasi (Check-in 3 hari terakhir hingga kemarin, hari ini siap check-in/No-Spend Day)
  const dailyCheckins: DailyCheckin[] = [
    {
      id: 'demo-checkin-1',
      user_id: DEMO_USER_ID,
      checkin_date: addDays(today, -3),
      source: 'no_spend_day',
      xp_earned: 20,
      created_at: nowIso,
    },
    {
      id: 'demo-checkin-2',
      user_id: DEMO_USER_ID,
      checkin_date: addDays(today, -2),
      source: 'transaction',
      xp_earned: 10,
      created_at: nowIso,
    },
    {
      id: 'demo-checkin-3',
      user_id: DEMO_USER_ID,
      checkin_date: addDays(today, -1),
      source: 'transaction',
      xp_earned: 10,
      created_at: nowIso,
    },
  ];

  const userBadges: UserBadge[] = [
    {
      id: 'demo-ub-1',
      user_id: DEMO_USER_ID,
      badge_code: 'first_tx',
      unlocked_at: nowIso,
    },
    {
      id: 'demo-ub-2',
      user_id: DEMO_USER_ID,
      badge_code: 'streak_3',
      unlocked_at: nowIso,
    },
    {
      id: 'demo-ub-3',
      user_id: DEMO_USER_ID,
      badge_code: 'first_usd_tx',
      unlocked_at: nowIso,
    },
  ];

  const gamificationProfile: GamificationProfile = {
    user_id: DEMO_USER_ID,
    xp: 195,
    level: 2,
    current_streak: 3,
    longest_streak: 6,
    last_checkin_date: addDays(today, -1),
    total_no_spend_days: 1,
    streak_freezes_available: 1,
    created_at: nowIso,
    updated_at: nowIso,
  };

  const subscriptions = createDefaultDemoSubscriptions(
    today,
    nowIso,
    wallets,
    categories,
  );

  return {
    version: 1,
    wallets,
    categories,
    transactions,
    debts,
    debt_payments,
    subscriptions,
    preferences,
    gamificationProfile,
    dailyCheckins,
    badgeDefinitions: DEFAULT_BADGE_DEFINITIONS.map((b) => ({ ...b })),
    userBadges,
  };
}
