// ============================================================================
// NARAUANG — TYPESCRIPT DOMAIN CONTRACTS, DTOs & REPOSITORY INTERFACES
// Selaras 100% dengan docs/DATABASE.sql & docs/SPEC.md
// ============================================================================

// ============================================================================
// 1. PRIMITIVE UNION TYPES & ENUMS
// ============================================================================

export type CurrencyCode = 'IDR' | 'USD';

export type WalletType = 'cash' | 'bank' | 'ewallet' | 'investment' | 'other';

export type CategoryType = 'income' | 'expense';

export type TransactionType = 'income' | 'expense' | 'transfer';

export type DebtType = 'receivable' | 'payable';

export type DebtStatus = 'open' | 'partial' | 'paid';

export type SubscriptionBillingCycle = 'weekly' | 'monthly' | 'yearly';

export type SubscriptionStatus = 'active' | 'paused';

export type ThemeMode = 'light' | 'dark' | 'system';

export type AuthMode = 'supabase' | 'demo';

export type CheckinSource = 'transaction' | 'no_spend_day' | 'streak_freeze';

export type BadgeCategory = 'consistency' | 'discipline' | 'exploration';

/**
 * Daftar kode badge bawaan.
 * Bagian `| (string & {})` menjaga autocomplete tetap aktif sekaligus
 * memungkinkan penambahan badge baru di database tanpa error tipe data.
 */
export type BadgeCode =
  | 'first_tx'
  | 'streak_3'
  | 'streak_7'
  | 'streak_30'
  | 'no_spend_5'
  | 'first_usd_tx'
  | 'home_customizer'
  | 'wallet_collector'
  | (string & {});

// ============================================================================
// 2. KONFIGURASI WIDGET HOME (ALA CASHEW)
// ============================================================================

export type HomeWidgetId =
  | 'balance_summary'
  | 'wallet_cards'
  | 'cashflow_calendar'
  | 'income_expense_chart'
  | 'category_donut'
  | 'gamification_streak'
  | 'recent_transactions'
  | 'upcoming_bills';

export interface HomeWidgetConfig {
  id: HomeWidgetId;
  visible: boolean;
  order: number;
}

export const DEFAULT_HOME_WIDGETS: HomeWidgetConfig[] = [
  { id: 'balance_summary', visible: true, order: 0 },
  { id: 'wallet_cards', visible: true, order: 1 },
  { id: 'cashflow_calendar', visible: true, order: 2 },
  { id: 'recent_transactions', visible: true, order: 3 },
  { id: 'gamification_streak', visible: false, order: 4 },
  { id: 'income_expense_chart', visible: false, order: 5 },
  { id: 'category_donut', visible: false, order: 6 },
  { id: 'upcoming_bills', visible: false, order: 7 },
];

// ============================================================================
// 3. ENTITAS DATABASE (1:1 DENGAN TABEL POSTGRESQL DI docs/DATABASE.sql)
// ============================================================================

export interface Wallet {
  id: string;
  user_id: string;
  name: string;
  currency: CurrencyCode;
  type: WalletType;
  icon: string;
  color: string;
  initial_balance: number;
  current_balance: number;
  is_archived: boolean;
  created_at: string; // ISO 8601 TIMESTAMPTZ
  updated_at: string; // ISO 8601 TIMESTAMPTZ
}

export interface Category {
  id: string;
  user_id: string;
  parent_id: string | null; // null = Kategori Induk, UUID = Sub-Kategori
  name: string;
  type: CategoryType;
  icon: string; // Nama ikon lucide-react (mis. 'utensils', 'coffee')
  color: string; // Hex color (mis. '#F97316')
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  wallet_id: string;
  destination_wallet_id: string | null; // Terisi hanya jika type === 'transfer'
  category_id: string | null; // null jika type === 'transfer'
  amount: number; // Nominal dalam mata uang wallet_id
  destination_amount: number | null; // Nominal masuk ke destination_wallet_id
  transaction_date: string; // Format 'YYYY-MM-DD'
  note: string | null;
  subscription_id?: string | null; // Terisi jika dibuat dari pembayaran langganan
  subscriptionId?: string | null; // Alias camelCase untuk kemudahan konsumsi UI
  created_at: string;
  updated_at: string;
}

export interface UserPreferences {
  user_id: string;
  theme: ThemeMode;
  usd_to_idr_rate: number;
  show_combined_balance: boolean;
  has_customized_home: boolean;
  home_widgets: HomeWidgetConfig[];
  created_at: string;
  updated_at: string;
}

export interface GamificationProfile {
  user_id: string;
  xp: number;
  level: number;
  current_streak: number;
  longest_streak: number;
  last_checkin_date: string | null; // Format 'YYYY-MM-DD'
  total_no_spend_days: number;
  streak_freezes_available: number;
  created_at: string;
  updated_at: string;
}

export interface DailyCheckin {
  id: string;
  user_id: string;
  checkin_date: string; // Format 'YYYY-MM-DD'
  source: CheckinSource;
  xp_earned: number;
  created_at: string;
}

export interface BadgeDefinition {
  code: BadgeCode;
  name: string;
  description: string;
  category: BadgeCategory;
  icon: string; // Nama ikon lucide-react
  xp_reward: number;
  sort_order: number;
  created_at: string;
}

export interface UserBadge {
  id: string;
  user_id: string;
  badge_code: BadgeCode;
  unlocked_at: string;
}

export interface Debt {
  id: string;
  user_id: string;
  type: DebtType;
  person_name: string;
  currency: CurrencyCode;
  total_amount: number;
  paid_amount: number;
  status: DebtStatus;
  wallet_id: string | null;
  affect_wallet: boolean;
  debt_date: string; // Format 'YYYY-MM-DD'
  due_date: string | null; // Format 'YYYY-MM-DD'
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface DebtPayment {
  id: string;
  user_id: string;
  debt_id: string;
  debt_type: DebtType;
  wallet_id: string | null;
  amount: number;
  payment_date: string; // Format 'YYYY-MM-DD'
  note: string | null;
  created_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  name: string;
  currency: CurrencyCode;
  amount: number;
  billing_cycle: SubscriptionBillingCycle;
  next_billing_date: string; // Format 'YYYY-MM-DD'
  wallet_id: string | null;
  category_id: string | null;
  reminder_days_before: number;
  status: SubscriptionStatus;
  note: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================================================
// 4. VIEW MODELS / ENRICHED ENTITIES (UNTUK KEBUTUHAN UI & ANALITIK)
// ============================================================================

/** Kategori Induk yang sudah digabungkan dengan daftar sub-kategorinya */
export interface CategoryWithChildren extends Category {
  parent_id: null;
  children: Category[];
}

/** Transaksi lengkap dengan objek relasi dompet & kategori untuk tampilan daftar */
export interface TransactionWithRelations extends Transaction {
  wallet?: Wallet;
  destination_wallet?: Wallet | null;
  category?: Category | null;
  parent_category?: Category | null;
}

/** Gabungan katalog badge dan status apakah sudah dibuka oleh pengguna */
export interface BadgeWithStatus extends BadgeDefinition {
  unlocked: boolean;
  unlocked_at: string | null;
}

/** Ringkasan arus kas per tanggal untuk Widget & Halaman Kalender */
export interface CalendarDaySummary {
  date: string; // 'YYYY-MM-DD'
  income: number;
  expense: number;
  net: number;
  transactionCount: number;
  isNoSpendDay: boolean;
}

/** Kejadian hutang/piutang (tanggal catat dan/atau jatuh tempo) pada tanggal kalender tertentu */
export interface CalendarDebtEvent {
  debt: Debt;
  isRecordedDate: boolean;
  isDueDate: boolean;
}

/** Titik data untuk Grafik Pemasukan vs Pengeluaran (Recharts) */
export interface CashflowChartPoint {
  label: string; // Mis. 'Sen', '01 Des', atau 'Minggu 1'
  dateKey: string;
  income: number;
  expense: number;
}

/** Irisan data untuk Diagram Donut Kategori Induk & Rincian Sub-Kategori */
export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  totalAmount: number;
  percentage: number; // 0 - 100
  transactionCount: number;
  subcategories?: CategoryBreakdownItem[]; // Dipakai di halaman Kategori
}

// ============================================================================
// 5. DTO (DATA TRANSFER OBJECTS) — INPUT FORM & MUTASI
// ============================================================================

export interface CreateWalletDTO {
  name: string;
  currency: CurrencyCode;
  type: WalletType;
  icon: string;
  color: string;
  initial_balance: number;
}

export interface UpdateWalletDTO {
  name?: string;
  type?: WalletType;
  icon?: string;
  color?: string;
  initial_balance?: number;
  is_archived?: boolean;
  // Catatan: currency sengaja tidak diubah setelah dibuat agar riwayat transaksi tidak rusak
}

export interface CreateCategoryDTO {
  parent_id: string | null;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
}

export interface UpdateCategoryDTO {
  name?: string;
  icon?: string;
  color?: string;
}

/**
 * Discriminated Union untuk Form Transaksi:
 * Mencegah bug di waktu kompilasi agar selaras dengan constraint SQL `chk_transaction_type_fields`.
 */
export interface CreateIncomeExpenseTransactionDTO {
  type: 'income' | 'expense';
  wallet_id: string;
  category_id: string | null;
  amount: number;
  transaction_date: string; // 'YYYY-MM-DD'
  note?: string | null;
}

export interface CreateTransferTransactionDTO {
  type: 'transfer';
  wallet_id: string;
  destination_wallet_id: string;
  amount: number; // Nominal keluar (mata uang dompet asal)
  destination_amount: number; // Nominal masuk (mata uang dompet tujuan)
  transaction_date: string; // 'YYYY-MM-DD'
  note?: string | null;
}

export type CreateTransactionDTO =
  | CreateIncomeExpenseTransactionDTO
  | CreateTransferTransactionDTO;

/** Update mengirim payload tervalidasi utuh agar aturan transfer vs non-transfer selalu aman */
export type UpdateTransactionDTO = CreateTransactionDTO;

export interface UpdatePreferencesDTO {
  theme?: ThemeMode;
  usd_to_idr_rate?: number;
  show_combined_balance?: boolean;
  has_customized_home?: boolean;
  home_widgets?: HomeWidgetConfig[];
}

export interface RecordCheckinDTO {
  checkin_date: string; // 'YYYY-MM-DD'
  source: CheckinSource;
  xp_earned: number;
}

export interface UpdateGamificationProfileDTO {
  xp?: number;
  level?: number;
  current_streak?: number;
  longest_streak?: number;
  last_checkin_date?: string | null;
  total_no_spend_days?: number;
  streak_freezes_available?: number;
}

export interface CreateDebtInput {
  type: DebtType;
  person_name: string;
  currency: CurrencyCode;
  total_amount: number;
  wallet_id?: string | null;
  affect_wallet: boolean;
  debt_date: string; // 'YYYY-MM-DD'
  due_date?: string | null; // 'YYYY-MM-DD'
  note?: string | null;
}

export interface UpdateDebtInput {
  type?: DebtType;
  person_name?: string;
  currency?: CurrencyCode;
  total_amount?: number;
  wallet_id?: string | null;
  affect_wallet?: boolean;
  debt_date?: string; // 'YYYY-MM-DD'
  due_date?: string | null; // 'YYYY-MM-DD'
  note?: string | null;
}

export interface CreateDebtPaymentInput {
  debt_id: string;
  debt_type?: DebtType;
  wallet_id?: string | null;
  amount: number;
  payment_date: string; // 'YYYY-MM-DD'
  note?: string | null;
}

export interface CreateSubscriptionInput {
  name: string;
  currency: CurrencyCode;
  amount: number;
  billing_cycle: SubscriptionBillingCycle;
  next_billing_date: string; // 'YYYY-MM-DD'
  wallet_id?: string | null;
  category_id?: string | null;
  reminder_days_before?: number;
  status?: SubscriptionStatus;
  note?: string | null;
}

export interface UpdateSubscriptionInput {
  name?: string;
  currency?: CurrencyCode;
  amount?: number;
  billing_cycle?: SubscriptionBillingCycle;
  next_billing_date?: string; // 'YYYY-MM-DD'
  wallet_id?: string | null;
  category_id?: string | null;
  reminder_days_before?: number;
  status?: SubscriptionStatus;
  note?: string | null;
}

export interface RecordSubscriptionPaymentInput {
  subscription_id: string;
  wallet_id: string;
  amount: number;
  payment_date: string; // 'YYYY-MM-DD'
  note?: string | null;
}

export interface RecordSubscriptionPaymentResult {
  transactionId: string;
  subscription: Subscription;
}

// ============================================================================
// 6. FILTER QUERIES (TRANSAKSI & ANALITIK)
// ============================================================================

export type AnalyticsCurrencyFilter = 'IDR' | 'USD' | 'COMBINED_IDR';

export type AnalyticsPeriod = 'weekly' | 'monthly';

export interface TransactionFilter {
  startDate?: string; // 'YYYY-MM-DD'
  endDate?: string; // 'YYYY-MM-DD'
  walletId?: string; // Cocok dengan wallet_id ATAU destination_wallet_id
  type?: TransactionType;
  categoryId?: string;
  search?: string;
  limit?: number;
}

export interface AnalyticsFilter {
  currency: AnalyticsCurrencyFilter; // Default: 'IDR'
  walletId: string | 'ALL'; // Default: 'ALL'
  period: AnalyticsPeriod; // 'weekly' | 'monthly'
  referenceDate: string; // 'YYYY-MM-DD' acuan minggu/bulan yang dilihat
}

export interface DateRangeFilter {
  startDate?: string;
  endDate?: string;
}

// ============================================================================
// 7. AUTENTIKASI & SESI
// ============================================================================

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  mode: AuthMode;
}

export interface AuthContextValue {
  user: AuthUser | null;
  mode: AuthMode | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signInWithGoogle: () => Promise<void>;
  enterDemoMode: () => void;
  signOut: () => Promise<void>;
}

// ============================================================================
// 8. KONTRAK REPOSITORY PATTERN (DIPAKAI OLEH SUPABASE & DEMO LOCAL)
// ============================================================================

export interface IWalletRepository {
  getAll(includeArchived?: boolean): Promise<Wallet[]>;
  getById(id: string): Promise<Wallet | null>;
  create(dto: CreateWalletDTO): Promise<Wallet>;
  update(id: string, dto: UpdateWalletDTO): Promise<Wallet>;
  delete(id: string): Promise<void>;
}

export interface ICategoryRepository {
  getAll(): Promise<Category[]>;
  create(dto: CreateCategoryDTO): Promise<Category>;
  update(id: string, dto: UpdateCategoryDTO): Promise<Category>;
  delete(id: string): Promise<void>;
}

export interface ITransactionRepository {
  getList(filter?: TransactionFilter): Promise<Transaction[]>;
  getById(id: string): Promise<Transaction | null>;
  create(dto: CreateTransactionDTO): Promise<Transaction>;
  update(id: string, dto: UpdateTransactionDTO): Promise<Transaction>;
  delete(id: string): Promise<void>;
}

export interface IPreferencesRepository {
  get(): Promise<UserPreferences>;
  update(dto: UpdatePreferencesDTO): Promise<UserPreferences>;
}

export interface IGamificationRepository {
  getProfile(): Promise<GamificationProfile>;
  updateProfile(dto: UpdateGamificationProfileDTO): Promise<GamificationProfile>;
  getCheckins(range?: DateRangeFilter): Promise<DailyCheckin[]>;
  recordCheckin(dto: RecordCheckinDTO): Promise<DailyCheckin>;
  getBadgeDefinitions(): Promise<BadgeDefinition[]>;
  getUserBadges(): Promise<UserBadge[]>;
  unlockBadge(badgeCode: BadgeCode): Promise<UserBadge>;
}

export interface IDebtRepository {
  listDebts(): Promise<Debt[]>;
  listPayments(debtId?: string): Promise<DebtPayment[]>;
  createDebt(input: CreateDebtInput): Promise<Debt>;
  updateDebt(id: string, input: UpdateDebtInput): Promise<Debt>;
  deleteDebt(id: string): Promise<void>;
  addPayment(input: CreateDebtPaymentInput): Promise<DebtPayment>;
  deletePayment(id: string): Promise<void>;
}

export interface ISubscriptionRepo {
  list(): Promise<Subscription[]>;
  getById(id: string): Promise<Subscription | null>;
  create(input: CreateSubscriptionInput): Promise<Subscription>;
  update(id: string, input: UpdateSubscriptionInput): Promise<Subscription>;
  delete(id: string): Promise<void>;
  recordPayment(
    input: RecordSubscriptionPaymentInput,
  ): Promise<RecordSubscriptionPaymentResult>;
}

export type ISubscriptionRepository = ISubscriptionRepo;

/**
 * Kontrak Agregat Utama (Unit of Work / Facade Repository).
 * Baik SupabaseRepository maupun DemoLocalRepository WAJIB mengimplementasikan interface ini.
 */
export interface INarauangRepository {
  readonly mode: AuthMode;
  readonly wallets: IWalletRepository;
  readonly categories: ICategoryRepository;
  readonly transactions: ITransactionRepository;
  readonly preferences: IPreferencesRepository;
  readonly gamification: IGamificationRepository;
  readonly debts: IDebtRepository;
  readonly subscriptions: ISubscriptionRepo;
  /** Reset seluruh data akun (dompet, kategori, transaksi, hutang/piutang, gamifikasi, preferensi) ke kondisi awal bersih */
  resetAccountData: () => Promise<void>;
  /** Khusus Mode Demo: mengembalikan data localStorage ke kondisi seed contoh 25 transaksi */
  resetDemoData?: () => Promise<void>;
}

// ============================================================================
// 9. HASIL EVALUASI GAMIFIKASI (OUTPUT SERVICE LAYER)
// ============================================================================

export interface GamificationActionResult {
  profile: GamificationProfile;
  checkinCreated: boolean;
  xpAdded: number;
  leveledUp: boolean;
  newlyUnlockedBadges: BadgeDefinition[];
}
