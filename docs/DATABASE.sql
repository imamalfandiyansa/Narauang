-- ============================================================================
-- NARAUANG — DATABASE SCHEMA, INDEXES, TRIGGERS, RLS & SEED (PostgreSQL / Supabase)
-- Target: Client-Agnostic Backend (Fase 1 Web PWA & Fase 2 Native/Flutter)
-- ============================================================================

-- Pastikan fungsi UUID tersedia
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. FUNGSI UTILITAS UMUM
-- ============================================================================

-- Otomatis memperbarui kolom updated_at setiap kali baris di-UPDATE
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. DEFINISI TABEL UTAMA
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 2.1 WALLETS (Dompet — Mata uang diikat di level dompet)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wallets (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name            TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  currency        TEXT NOT NULL CHECK (currency IN ('IDR', 'USD')),
  type            TEXT NOT NULL DEFAULT 'cash'
                  CHECK (type IN ('cash', 'bank', 'ewallet', 'investment', 'other')),
  icon            TEXT NOT NULL DEFAULT 'wallet',
  color           TEXT NOT NULL DEFAULT '#10B981',
  initial_balance NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
  current_balance NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
  is_archived     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2.2 CATEGORIES (Kategori 2 Tingkat: Induk & Sub-Kategori)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_id   UUID NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  name        TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  type        TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  icon        TEXT NOT NULL DEFAULT 'tag',
  color       TEXT NOT NULL DEFAULT '#6366F1',
  is_default  BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_category_not_self_parent CHECK (parent_id IS NULL OR parent_id <> id)
);

-- ----------------------------------------------------------------------------
-- 2.3 TRANSACTIONS (Single-Row untuk Income, Expense, & Cross-Currency Transfer)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.transactions (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type                  TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
  wallet_id             UUID NOT NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
  destination_wallet_id UUID NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
  category_id           UUID NULL REFERENCES public.categories(id) ON DELETE SET NULL,
  amount                NUMERIC(18, 2) NOT NULL CHECK (amount > 0),
  destination_amount    NUMERIC(18, 2) NULL CHECK (destination_amount IS NULL OR destination_amount > 0),
  transaction_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  note                  TEXT NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Integritas aturan transfer vs non-transfer (Keputusan Opsi A)
  CONSTRAINT chk_transaction_type_fields CHECK (
    (
      type = 'transfer'
      AND destination_wallet_id IS NOT NULL
      AND destination_wallet_id <> wallet_id
      AND destination_amount IS NOT NULL
      AND category_id IS NULL
    )
    OR
    (
      type IN ('income', 'expense')
      AND destination_wallet_id IS NULL
      AND destination_amount IS NULL
    )
  )
);

-- ----------------------------------------------------------------------------
-- 2.4 USER PREFERENCES (Tema, Kurs Manual USD->IDR, & Susunan Widget Home)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id               UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  theme                 TEXT NOT NULL DEFAULT 'system'
                        CHECK (theme IN ('light', 'dark', 'system')),
  usd_to_idr_rate       NUMERIC(18, 2) NOT NULL DEFAULT 16000.00 CHECK (usd_to_idr_rate > 0),
  show_combined_balance BOOLEAN NOT NULL DEFAULT FALSE,
  has_customized_home   BOOLEAN NOT NULL DEFAULT FALSE,
  home_widgets          JSONB NOT NULL DEFAULT '[
    {"id": "balance_summary", "visible": true, "order": 0},
    {"id": "cashflow_calendar", "visible": true, "order": 1},
    {"id": "income_expense_chart", "visible": true, "order": 2},
    {"id": "category_donut", "visible": true, "order": 3},
    {"id": "gamification_streak", "visible": true, "order": 4},
    {"id": "recent_transactions", "visible": true, "order": 5}
  ]'::JSONB,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2.5 GAMIFICATION (Profil, Check-in Harian, Katalog Badge, & Badge Pengguna)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.gamification_profiles (
  user_id                  UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  xp                       INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  level                    INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
  current_streak           INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak           INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  last_checkin_date        DATE NULL,
  total_no_spend_days      INTEGER NOT NULL DEFAULT 0 CHECK (total_no_spend_days >= 0),
  streak_freezes_available INTEGER NOT NULL DEFAULT 0 CHECK (streak_freezes_available >= 0),
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.daily_checkins (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  checkin_date DATE NOT NULL,
  source       TEXT NOT NULL CHECK (source IN ('transaction', 'no_spend_day', 'streak_freeze')),
  xp_earned    INTEGER NOT NULL DEFAULT 10 CHECK (xp_earned >= 0),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_daily_checkins_user_date UNIQUE (user_id, checkin_date)
);

CREATE TABLE IF NOT EXISTS public.badge_definitions (
  code        TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT NOT NULL,
  category    TEXT NOT NULL CHECK (category IN ('consistency', 'discipline', 'exploration')),
  icon        TEXT NOT NULL,
  xp_reward   INTEGER NOT NULL DEFAULT 50 CHECK (xp_reward >= 0),
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_badges (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  badge_code  TEXT NOT NULL REFERENCES public.badge_definitions(code) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_user_badges_user_code UNIQUE (user_id, badge_code)
);

-- ============================================================================
-- 3. INDEKS PERFORMA (Optimasi Query Kalender, Analitik, & Filter)
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_wallets_user_id
  ON public.wallets (user_id);

CREATE INDEX IF NOT EXISTS idx_categories_user_parent
  ON public.categories (user_id, parent_id);

-- Indeks utama untuk Kalender Arus Kas, Daftar Transaksi Terbaru, dan Grafik rentang waktu
CREATE INDEX IF NOT EXISTS idx_transactions_user_date
  ON public.transactions (user_id, transaction_date DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_user_wallet
  ON public.transactions (user_id, wallet_id);

-- Partial index: hanya mengindeks baris transfer dan baris berkategori agar hemat ruang
CREATE INDEX IF NOT EXISTS idx_transactions_dest_wallet
  ON public.transactions (destination_wallet_id)
  WHERE destination_wallet_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_transactions_category
  ON public.transactions (category_id)
  WHERE category_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_daily_checkins_user_date
  ON public.daily_checkins (user_id, checkin_date DESC);

CREATE INDEX IF NOT EXISTS idx_user_badges_user_id
  ON public.user_badges (user_id);

-- ============================================================================
-- 4. TRIGGERS INTEGRITAS DATA & SINKRONISASI SALDO (KEPUTUSAN OPSI A)
-- ============================================================================

-- 4.1 Trigger updated_at di semua tabel yang dapat diubah
DROP TRIGGER IF EXISTS trg_wallets_updated_at ON public.wallets;
CREATE TRIGGER trg_wallets_updated_at
  BEFORE UPDATE ON public.wallets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_transactions_updated_at ON public.transactions;
CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_user_preferences_updated_at ON public.user_preferences;
CREATE TRIGGER trg_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_gamification_profiles_updated_at ON public.gamification_profiles;
CREATE TRIGGER trg_gamification_profiles_updated_at
  BEFORE UPDATE ON public.gamification_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4.2 Pastikan struktur kategori maksimal 2 tingkat (Induk -> Sub-Kategori)
--     dan tipe sub-kategori harus sama dengan kategori induknya
CREATE OR REPLACE FUNCTION public.enforce_two_level_category()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_parent_parent_id UUID;
  v_parent_type      TEXT;
  v_parent_user_id   UUID;
BEGIN
  IF NEW.parent_id IS NOT NULL THEN
    SELECT parent_id, type, user_id
    INTO v_parent_parent_id, v_parent_type, v_parent_user_id
    FROM public.categories
    WHERE id = NEW.parent_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Kategori induk tidak ditemukan.';
    END IF;

    IF v_parent_user_id <> NEW.user_id THEN
      RAISE EXCEPTION 'Kategori induk bukan milik pengguna ini.';
    END IF;

    IF v_parent_parent_id IS NOT NULL THEN
      RAISE EXCEPTION 'Struktur kategori hanya mendukung maksimal 2 tingkat (Induk dan Sub-Kategori).';
    END IF;

    IF v_parent_type <> NEW.type THEN
      RAISE EXCEPTION 'Tipe sub-kategori (%) harus sama dengan tipe kategori induk (%).', NEW.type, v_parent_type;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_two_level_category ON public.categories;
CREATE TRIGGER trg_enforce_two_level_category
  BEFORE INSERT OR UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.enforce_two_level_category();

-- 4.3 Sinkronisasi saldo saat dompet baru dibuat atau initial_balance diedit
CREATE OR REPLACE FUNCTION public.sync_wallet_initial_balance()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.current_balance := NEW.initial_balance;
  ELSIF TG_OP = 'UPDATE' AND NEW.initial_balance IS DISTINCT FROM OLD.initial_balance THEN
    NEW.current_balance := OLD.current_balance + (NEW.initial_balance - OLD.initial_balance);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_wallet_initial_balance ON public.wallets;
CREATE TRIGGER trg_sync_wallet_initial_balance
  BEFORE INSERT OR UPDATE OF initial_balance ON public.wallets
  FOR EACH ROW EXECUTE FUNCTION public.sync_wallet_initial_balance();

-- 4.4 Sinkronisasi otomatis wallets.current_balance saat transaksi INSERT/UPDATE/DELETE
CREATE OR REPLACE FUNCTION public.sync_wallet_balance_on_transaction()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- 1) Batalkan efek transaksi lama (khusus DELETE dan UPDATE)
  IF TG_OP IN ('DELETE', 'UPDATE') THEN
    IF OLD.type = 'income' THEN
      UPDATE public.wallets
      SET current_balance = current_balance - OLD.amount
      WHERE id = OLD.wallet_id;

    ELSIF OLD.type = 'expense' THEN
      UPDATE public.wallets
      SET current_balance = current_balance + OLD.amount
      WHERE id = OLD.wallet_id;

    ELSIF OLD.type = 'transfer' THEN
      UPDATE public.wallets
      SET current_balance = current_balance + OLD.amount
      WHERE id = OLD.wallet_id;

      UPDATE public.wallets
      SET current_balance = current_balance - OLD.destination_amount
      WHERE id = OLD.destination_wallet_id;
    END IF;
  END IF;

  -- 2) Terapkan efek transaksi baru (khusus INSERT dan UPDATE)
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    IF NEW.type = 'income' THEN
      UPDATE public.wallets
      SET current_balance = current_balance + NEW.amount
      WHERE id = NEW.wallet_id;

    ELSIF NEW.type = 'expense' THEN
      UPDATE public.wallets
      SET current_balance = current_balance - NEW.amount
      WHERE id = NEW.wallet_id;

    ELSIF NEW.type = 'transfer' THEN
      UPDATE public.wallets
      SET current_balance = current_balance - NEW.amount
      WHERE id = NEW.wallet_id;

      UPDATE public.wallets
      SET current_balance = current_balance + NEW.destination_amount
      WHERE id = NEW.destination_wallet_id;
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_wallet_balance ON public.transactions;
CREATE TRIGGER trg_sync_wallet_balance
  AFTER INSERT OR UPDATE OR DELETE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.sync_wallet_balance_on_transaction();

-- ============================================================================
-- 5. SEED KATALOG BADGE AWAL (8 Badge — Mudah Ditambah Tanpa Migrasi Skema)
-- ============================================================================

INSERT INTO public.badge_definitions (code, name, description, category, icon, xp_reward, sort_order)
VALUES
  ('first_tx',         'Langkah Pertama',     'Mencatat transaksi pertamamu di Narauang.',                  'discipline',  'sparkles',         30,  1),
  ('streak_3',         '3 Hari Konsisten',    'Menjaga streak check-in selama 3 hari berturut-turut.',      'consistency', 'flame',            50,  2),
  ('streak_7',         'Pejuang Mingguan',    'Menjaga streak check-in selama 7 hari berturut-turut.',      'consistency', 'award',            100, 3),
  ('streak_30',        'Master Disiplin',     'Menjaga streak check-in selama 30 hari berturut-turut.',     'consistency', 'trophy',           300, 4),
  ('no_spend_5',       'Rem Pengeluaran',     'Berhasil mencatat 5 kali No-Spend Day.',                     'discipline',  'shield-check',     100, 5),
  ('first_usd_tx',     'Warga Global',        'Mencatat transaksi pertama menggunakan dompet USD.',         'discipline',  'globe',            75,  6),
  ('home_customizer',  'Arsitek Dashboard',   'Pertama kali mengubah susunan atau visibilitas widget Home.','exploration', 'layout-dashboard', 50,  7),
  ('wallet_collector', 'Diversifikasi Dompet','Memiliki minimal 4 dompet aktif untuk memisahkan pos dana.', 'exploration', 'wallet-cards',     75,  8)
ON CONFLICT (code) DO UPDATE SET
  name        = EXCLUDED.name,
  description = EXCLUDED.description,
  category    = EXCLUDED.category,
  icon        = EXCLUDED.icon,
  xp_reward   = EXCLUDED.xp_reward,
  sort_order  = EXCLUDED.sort_order;

-- ============================================================================
-- 6. INISIALISASI OTOMATIS PENGGUNA BARU (COPY-ON-SIGNUP)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_parent_id UUID;
BEGIN
  -- 6.1 Preferensi default pengguna
  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  -- 6.2 Profil gamifikasi awal
  INSERT INTO public.gamification_profiles (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  -- 6.3 Dompet awal (Dual Currency IDR & USD siap pakai)
  INSERT INTO public.wallets (user_id, name, currency, type, icon, color, initial_balance)
  VALUES
    (NEW.id, 'Cash',            'IDR', 'cash',       'banknote',      '#10B981', 0.00),
    (NEW.id, 'Bank / E-Wallet', 'IDR', 'bank',       'landmark',      '#3B82F6', 0.00),
    (NEW.id, 'Investasi USD',   'USD', 'investment', 'trending-up',   '#8B5CF6', 0.00);

  -- 6.4 Kategori Induk & Sub-Kategori Bawaan (10 Kategori Induk)

  -- [1] Makanan & Minuman (expense)
  INSERT INTO public.categories (user_id, name, type, icon, color, is_default)
  VALUES (NEW.id, 'Makanan & Minuman', 'expense', 'utensils', '#F97316', TRUE)
  RETURNING id INTO v_parent_id;

  INSERT INTO public.categories (user_id, parent_id, name, type, icon, color, is_default) VALUES
    (NEW.id, v_parent_id, 'Makan Harian',    'expense', 'soup',          '#F97316', TRUE),
    (NEW.id, v_parent_id, 'Kopi & Jajan',    'expense', 'coffee',        '#F97316', TRUE),
    (NEW.id, v_parent_id, 'Belanja Bahan',   'expense', 'shopping-cart', '#F97316', TRUE);

  -- [2] Transportasi (expense)
  INSERT INTO public.categories (user_id, name, type, icon, color, is_default)
  VALUES (NEW.id, 'Transportasi', 'expense', 'car', '#0EA5E9', TRUE)
  RETURNING id INTO v_parent_id;

  INSERT INTO public.categories (user_id, parent_id, name, type, icon, color, is_default) VALUES
    (NEW.id, v_parent_id, 'BBM / Bensin',     'expense', 'fuel',         '#0EA5E9', TRUE),
    (NEW.id, v_parent_id, 'Parkir & Tol',     'expense', 'circle-parking','#0EA5E9', TRUE),
    (NEW.id, v_parent_id, 'Servis & Perawatan','expense','wrench',       '#0EA5E9', TRUE),
    (NEW.id, v_parent_id, 'Ojek / Umum',      'expense', 'bus',          '#0EA5E9', TRUE);

  -- [3] Pendidikan / Kuliah (expense)
  INSERT INTO public.categories (user_id, name, type, icon, color, is_default)
  VALUES (NEW.id, 'Pendidikan & Kuliah', 'expense', 'graduation-cap', '#6366F1', TRUE)
  RETURNING id INTO v_parent_id;

  INSERT INTO public.categories (user_id, parent_id, name, type, icon, color, is_default) VALUES
    (NEW.id, v_parent_id, 'Buku & Fotokopi',  'expense', 'book-open',    '#6366F1', TRUE),
    (NEW.id, v_parent_id, 'Kursus & Sertifikasi','expense','laptop',     '#6366F1', TRUE),
    (NEW.id, v_parent_id, 'Alat Tulis',       'expense', 'pencil',       '#6366F1', TRUE);

  -- [4] Tagihan & Utilitas (expense)
  INSERT INTO public.categories (user_id, name, type, icon, color, is_default)
  VALUES (NEW.id, 'Tagihan & Utilitas', 'expense', 'receipt', '#EAB308', TRUE)
  RETURNING id INTO v_parent_id;

  INSERT INTO public.categories (user_id, parent_id, name, type, icon, color, is_default) VALUES
    (NEW.id, v_parent_id, 'Pulsa & Internet', 'expense', 'wifi',         '#EAB308', TRUE),
    (NEW.id, v_parent_id, 'Listrik & Air',    'expense', 'zap',          '#EAB308', TRUE),
    (NEW.id, v_parent_id, 'Langganan Digital','expense', 'repeat',       '#EAB308', TRUE);

  -- [5] Kebutuhan Pribadi (expense)
  INSERT INTO public.categories (user_id, name, type, icon, color, is_default)
  VALUES (NEW.id, 'Kebutuhan Pribadi', 'expense', 'user', '#EC4899', TRUE)
  RETURNING id INTO v_parent_id;

  INSERT INTO public.categories (user_id, parent_id, name, type, icon, color, is_default) VALUES
    (NEW.id, v_parent_id, 'Perawatan Diri',   'expense', 'sparkles',     '#EC4899', TRUE),
    (NEW.id, v_parent_id, 'Pakaian',          'expense', 'shirt',        '#EC4899', TRUE),
    (NEW.id, v_parent_id, 'Laundry',          'expense', 'washing-machine','#EC4899', TRUE);

  -- [6] Kesehatan (expense)
  INSERT INTO public.categories (user_id, name, type, icon, color, is_default)
  VALUES (NEW.id, 'Kesehatan', 'expense', 'heart-pulse', '#EF4444', TRUE)
  RETURNING id INTO v_parent_id;

  INSERT INTO public.categories (user_id, parent_id, name, type, icon, color, is_default) VALUES
    (NEW.id, v_parent_id, 'Obat & Vitamin',   'expense', 'pill',         '#EF4444', TRUE),
    (NEW.id, v_parent_id, 'Dokter & Klinik',  'expense', 'stethoscope',  '#EF4444', TRUE);

  -- [7] Hiburan (expense)
  INSERT INTO public.categories (user_id, name, type, icon, color, is_default)
  VALUES (NEW.id, 'Hiburan', 'expense', 'gamepad-2', '#A855F7', TRUE)
  RETURNING id INTO v_parent_id;

  INSERT INTO public.categories (user_id, parent_id, name, type, icon, color, is_default) VALUES
    (NEW.id, v_parent_id, 'Game & Hobi',      'expense', 'joystick',     '#A855F7', TRUE),
    (NEW.id, v_parent_id, 'Nongkrong & Wisata','expense','compass',      '#A855F7', TRUE);

  -- [8] Investasi & Tabungan (expense — pencatatan alokasi rutin jika tidak via transfer)
  INSERT INTO public.categories (user_id, name, type, icon, color, is_default)
  VALUES (NEW.id, 'Investasi & Tabungan', 'expense', 'piggy-bank', '#14B8A6', TRUE)
  RETURNING id INTO v_parent_id;

  INSERT INTO public.categories (user_id, parent_id, name, type, icon, color, is_default) VALUES
    (NEW.id, v_parent_id, 'Dana Darurat',     'expense', 'shield',       '#14B8A6', TRUE),
    (NEW.id, v_parent_id, 'Saham / Reksa Dana','expense','candlestick-chart','#14B8A6', TRUE);

  -- [9] Pemasukan / Gaji (income)
  INSERT INTO public.categories (user_id, name, type, icon, color, is_default)
  VALUES (NEW.id, 'Pemasukan & Gaji', 'income', 'banknote', '#22C55E', TRUE)
  RETURNING id INTO v_parent_id;

  INSERT INTO public.categories (user_id, parent_id, name, type, icon, color, is_default) VALUES
    (NEW.id, v_parent_id, 'Gaji / Part-time', 'income',  'briefcase',    '#22C55E', TRUE),
    (NEW.id, v_parent_id, 'Uang Saku / Beasiswa','income','wallet',      '#22C55E', TRUE),
    (NEW.id, v_parent_id, 'Freelance / Proyek','income', 'code-2',       '#22C55E', TRUE),
    (NEW.id, v_parent_id, 'Dividen / Return', 'income',  'trending-up',  '#22C55E', TRUE);

  -- [10] Lainnya (expense & income)
  INSERT INTO public.categories (user_id, name, type, icon, color, is_default)
  VALUES (NEW.id, 'Lainnya', 'expense', 'ellipsis', '#64748B', TRUE);

  INSERT INTO public.categories (user_id, name, type, icon, color, is_default)
  VALUES (NEW.id, 'Pemasukan Lainnya', 'income', 'plus-circle', '#64748B', TRUE);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 7. ROW LEVEL SECURITY (RLS) — KEAMANAN KETAT PER PENGGUNA
-- ============================================================================

ALTER TABLE public.wallets               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gamification_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_checkins        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badge_definitions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges           ENABLE ROW LEVEL SECURITY;

-- 7.1 WALLETS
DROP POLICY IF EXISTS "wallets_select_own" ON public.wallets;
CREATE POLICY "wallets_select_own" ON public.wallets
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "wallets_insert_own" ON public.wallets;
CREATE POLICY "wallets_insert_own" ON public.wallets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "wallets_update_own" ON public.wallets;
CREATE POLICY "wallets_update_own" ON public.wallets
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "wallets_delete_own" ON public.wallets;
CREATE POLICY "wallets_delete_own" ON public.wallets
  FOR DELETE USING (auth.uid() = user_id);

-- 7.2 CATEGORIES
DROP POLICY IF EXISTS "categories_select_own" ON public.categories;
CREATE POLICY "categories_select_own" ON public.categories
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "categories_insert_own" ON public.categories;
CREATE POLICY "categories_insert_own" ON public.categories
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "categories_update_own" ON public.categories;
CREATE POLICY "categories_update_own" ON public.categories
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "categories_delete_own" ON public.categories;
CREATE POLICY "categories_delete_own" ON public.categories
  FOR DELETE USING (auth.uid() = user_id);

-- 7.3 TRANSACTIONS (Validasi user_id + validasi kepemilikan dompet & kategori)
DROP POLICY IF EXISTS "transactions_select_own" ON public.transactions;
CREATE POLICY "transactions_select_own" ON public.transactions
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "transactions_insert_own" ON public.transactions;
CREATE POLICY "transactions_insert_own" ON public.transactions
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.wallets w
      WHERE w.id = wallet_id AND w.user_id = auth.uid()
    )
    AND (
      destination_wallet_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.wallets dw
        WHERE dw.id = destination_wallet_id AND dw.user_id = auth.uid()
      )
    )
    AND (
      category_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.categories c
        WHERE c.id = category_id AND c.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "transactions_update_own" ON public.transactions;
CREATE POLICY "transactions_update_own" ON public.transactions
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.wallets w
      WHERE w.id = wallet_id AND w.user_id = auth.uid()
    )
    AND (
      destination_wallet_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.wallets dw
        WHERE dw.id = destination_wallet_id AND dw.user_id = auth.uid()
      )
    )
    AND (
      category_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.categories c
        WHERE c.id = category_id AND c.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "transactions_delete_own" ON public.transactions;
CREATE POLICY "transactions_delete_own" ON public.transactions
  FOR DELETE USING (auth.uid() = user_id);

-- 7.4 USER PREFERENCES
DROP POLICY IF EXISTS "preferences_select_own" ON public.user_preferences;
CREATE POLICY "preferences_select_own" ON public.user_preferences
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "preferences_insert_own" ON public.user_preferences;
CREATE POLICY "preferences_insert_own" ON public.user_preferences
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "preferences_update_own" ON public.user_preferences;
CREATE POLICY "preferences_update_own" ON public.user_preferences
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 7.5 GAMIFICATION PROFILES
DROP POLICY IF EXISTS "gamification_profiles_select_own" ON public.gamification_profiles;
CREATE POLICY "gamification_profiles_select_own" ON public.gamification_profiles
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "gamification_profiles_insert_own" ON public.gamification_profiles;
CREATE POLICY "gamification_profiles_insert_own" ON public.gamification_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "gamification_profiles_update_own" ON public.gamification_profiles;
CREATE POLICY "gamification_profiles_update_own" ON public.gamification_profiles
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 7.6 DAILY CHECKINS
DROP POLICY IF EXISTS "daily_checkins_select_own" ON public.daily_checkins;
CREATE POLICY "daily_checkins_select_own" ON public.daily_checkins
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_checkins_insert_own" ON public.daily_checkins;
CREATE POLICY "daily_checkins_insert_own" ON public.daily_checkins
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_checkins_update_own" ON public.daily_checkins;
CREATE POLICY "daily_checkins_update_own" ON public.daily_checkins
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_checkins_delete_own" ON public.daily_checkins;
CREATE POLICY "daily_checkins_delete_own" ON public.daily_checkins
  FOR DELETE USING (auth.uid() = user_id);

-- 7.7 BADGE DEFINITIONS (Read-only untuk semua pengguna terautentikasi)
DROP POLICY IF EXISTS "badge_definitions_select_authenticated" ON public.badge_definitions;
CREATE POLICY "badge_definitions_select_authenticated" ON public.badge_definitions
  FOR SELECT TO authenticated USING (TRUE);

-- 7.8 USER BADGES
DROP POLICY IF EXISTS "user_badges_select_own" ON public.user_badges;
CREATE POLICY "user_badges_select_own" ON public.user_badges
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_badges_insert_own" ON public.user_badges;
CREATE POLICY "user_badges_insert_own" ON public.user_badges
  FOR INSERT WITH CHECK (auth.uid() = user_id);