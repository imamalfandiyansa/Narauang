import { addDays, getTodayDateString } from '../lib/date';
import type {
  BadgeCode,
  BadgeDefinition,
  BadgeWithStatus,
  DailyCheckin,
  GamificationActionResult,
  GamificationProfile,
  INarauangRepository,
  UserBadge,
} from '../types';

export const XP_PER_TRANSACTION_CHECKIN = 10;
export const XP_PER_NO_SPEND_DAY = 20;
export const XP_PER_LEVEL = 100;

export function calculateLevelFromXp(xp: number): number {
  return Math.max(1, Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1);
}

export function getXpLevelProgress(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  const safeXp = Math.max(0, xp);
  const level = calculateLevelFromXp(safeXp);
  const currentLevelXp = safeXp % XP_PER_LEVEL;
  const nextLevelXp = XP_PER_LEVEL;
  const progressPercent = Math.min(
    100,
    Math.round((currentLevelXp / nextLevelXp) * 100),
  );
  return { level, currentLevelXp, nextLevelXp, progressPercent };
}

/**
 * Menghitung current_streak, longest_streak, dan tanggal check-in terakhir
 * secara deterministik dari riwayat daily_checkins.
 */
export function computeStreaksFromCheckins(
  checkins: DailyCheckin[],
  today: string = getTodayDateString(),
): {
  currentStreak: number;
  longestStreak: number;
  lastCheckinDate: string | null;
  totalNoSpendDays: number;
} {
  const uniqueDates = Array.from(
    new Set(checkins.map((c) => c.checkin_date)),
  ).sort(); // Ascending YYYY-MM-DD

  const totalNoSpendDays = checkins.filter(
    (c) => c.source === 'no_spend_day',
  ).length;

  if (uniqueDates.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      lastCheckinDate: null,
      totalNoSpendDays,
    };
  }

  // Hitung longest streak sepanjang riwayat
  let longestStreak = 1;
  let running = 1;
  for (let i = 1; i < uniqueDates.length; i += 1) {
    const expectedNext = addDays(uniqueDates[i - 1], 1);
    if (uniqueDates[i] === expectedNext) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 1;
    }
  }

  // Hitung current streak (aktif jika hari ini atau kemarin tercatat check-in)
  const dateSet = new Set(uniqueDates);
  const yesterday = addDays(today, -1);
  let anchor: string | null = null;

  if (dateSet.has(today)) {
    anchor = today;
  } else if (dateSet.has(yesterday)) {
    anchor = yesterday;
  }

  let currentStreak = 0;
  if (anchor) {
    let cursor = anchor;
    while (dateSet.has(cursor)) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    }
  }

  return {
    currentStreak,
    longestStreak,
    lastCheckinDate: uniqueDates[uniqueDates.length - 1] ?? null,
    totalNoSpendDays,
  };
}

export function mergeBadgesWithStatus(
  definitions: BadgeDefinition[],
  userBadges: UserBadge[],
): BadgeWithStatus[] {
  const unlockedMap = new Map<BadgeCode, UserBadge>();
  for (const ub of userBadges) {
    unlockedMap.set(ub.badge_code, ub);
  }

  return definitions
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((def) => {
      const unlocked = unlockedMap.get(def.code);
      return {
        ...def,
        unlocked: Boolean(unlocked),
        unlocked_at: unlocked?.unlocked_at ?? null,
      };
    });
}

/**
 * Mengevaluasi syarat 8 badge bawaan, membuka badge baru yang terpenuhi,
 * menambahkan XP reward-nya, dan menyinkronkan profil gamifikasi.
 */
export async function evaluateAndSyncGamification(
  repository: INarauangRepository,
  options: {
    checkinCreated?: boolean;
    baseXpAdded?: number;
    today?: string;
  } = {},
): Promise<GamificationActionResult> {
  const today = options.today ?? getTodayDateString();
  const baseXpAdded = options.baseXpAdded ?? 0;
  const checkinCreated = options.checkinCreated ?? false;

  const [
    profile,
    checkins,
    badgeDefinitions,
    userBadges,
    wallets,
    transactions,
    preferences,
  ] = await Promise.all([
    repository.gamification.getProfile(),
    repository.gamification.getCheckins(),
    repository.gamification.getBadgeDefinitions(),
    repository.gamification.getUserBadges(),
    repository.wallets.getAll(true),
    repository.transactions.getList(),
    repository.preferences.get(),
  ]);

  const streakMetrics = computeStreaksFromCheckins(checkins, today);
  const nextCurrentStreak = streakMetrics.currentStreak;
  const nextLongestStreak = Math.max(
    profile.longest_streak,
    streakMetrics.longestStreak,
    nextCurrentStreak,
  );
  const nextTotalNoSpend = streakMetrics.totalNoSpendDays;

  const walletMap = new Map(wallets.map((w) => [w.id, w]));
  const activeWalletCount = wallets.filter((w) => !w.is_archived).length;
  const hasUsdTransaction = transactions.some((tx) => {
    const sourceCur = walletMap.get(tx.wallet_id)?.currency;
    const destCur = tx.destination_wallet_id
      ? walletMap.get(tx.destination_wallet_id)?.currency
      : undefined;
    return sourceCur === 'USD' || destCur === 'USD';
  });

  const unlockedSet = new Set<BadgeCode>(userBadges.map((ub) => ub.badge_code));

  const badgeConditions: Record<string, boolean> = {
    first_tx: transactions.length >= 1,
    streak_3: nextLongestStreak >= 3 || nextCurrentStreak >= 3,
    streak_7: nextLongestStreak >= 7 || nextCurrentStreak >= 7,
    streak_30: nextLongestStreak >= 30 || nextCurrentStreak >= 30,
    no_spend_5: nextTotalNoSpend >= 5,
    first_usd_tx: hasUsdTransaction,
    home_customizer: preferences.has_customized_home,
    wallet_collector: activeWalletCount >= 4,
  };

  const newlyUnlockedBadges: BadgeDefinition[] = [];
  let badgeXpAdded = 0;

  for (const def of badgeDefinitions) {
    if (unlockedSet.has(def.code)) continue;
    if (badgeConditions[def.code]) {
      await repository.gamification.unlockBadge(def.code);
      unlockedSet.add(def.code);
      newlyUnlockedBadges.push(def);
      badgeXpAdded += def.xp_reward;
    }
  }

  const totalXpAdded = baseXpAdded + badgeXpAdded;
  const nextXp = profile.xp + totalXpAdded;
  const nextLevel = calculateLevelFromXp(nextXp);
  const leveledUp = nextLevel > profile.level;

  const needsProfileUpdate =
    totalXpAdded > 0 ||
    nextLevel !== profile.level ||
    nextCurrentStreak !== profile.current_streak ||
    nextLongestStreak !== profile.longest_streak ||
    streakMetrics.lastCheckinDate !== profile.last_checkin_date ||
    nextTotalNoSpend !== profile.total_no_spend_days;

  let updatedProfile: GamificationProfile = profile;
  if (needsProfileUpdate) {
    updatedProfile = await repository.gamification.updateProfile({
      xp: nextXp,
      level: nextLevel,
      current_streak: nextCurrentStreak,
      longest_streak: nextLongestStreak,
      last_checkin_date: streakMetrics.lastCheckinDate,
      total_no_spend_days: nextTotalNoSpend,
    });
  }

  return {
    profile: updatedProfile,
    checkinCreated,
    xpAdded: totalXpAdded,
    leveledUp,
    newlyUnlockedBadges,
  };
}

/**
 * Dipanggil otomatis ketika transaksi baru dibuat melalui transactionService.
 * Mencatat check-in harian (source: 'transaction'). Jika hari itu sebelumnya
 * sudah ditandai 'no_spend_day', status check-in diperbarui menjadi 'transaction'.
 */
export async function recordTransactionCheckin(
  repository: INarauangRepository,
  today: string = getTodayDateString(),
): Promise<GamificationActionResult> {
  const existingCheckins = await repository.gamification.getCheckins({
    startDate: today,
    endDate: today,
  });
  const todayCheckin = existingCheckins.find((c) => c.checkin_date === today);

  let checkinCreated = false;
  let baseXpAdded = 0;

  if (!todayCheckin) {
    await repository.gamification.recordCheckin({
      checkin_date: today,
      source: 'transaction',
      xp_earned: XP_PER_TRANSACTION_CHECKIN,
    });
    checkinCreated = true;
    baseXpAdded = XP_PER_TRANSACTION_CHECKIN;
  } else if (todayCheckin.source === 'no_spend_day') {
    // Perbarui check-in hari ini dari no_spend_day -> transaction via upsert
    await repository.gamification.recordCheckin({
      checkin_date: today,
      source: 'transaction',
      xp_earned: XP_PER_TRANSACTION_CHECKIN,
    });
  }

  return evaluateAndSyncGamification(repository, {
    checkinCreated,
    baseXpAdded,
    today,
  });
}

/**
 * Menandai hari ini sebagai No-Spend Day (+20 XP & menjaga/menaikkan streak).
 */
export async function markNoSpendDay(
  repository: INarauangRepository,
  today: string = getTodayDateString(),
): Promise<GamificationActionResult> {
  const [todayCheckins, todayExpenses] = await Promise.all([
    repository.gamification.getCheckins({ startDate: today, endDate: today }),
    repository.transactions.getList({
      startDate: today,
      endDate: today,
      type: 'expense',
    }),
  ]);

  if (todayExpenses.length > 0) {
    throw new Error(
      'Sudah ada transaksi pengeluaran hari ini. No-Spend Day hanya dapat diklaim di hari tanpa pengeluaran.',
    );
  }

  const existingToday = todayCheckins.find((c) => c.checkin_date === today);
  if (existingToday?.source === 'no_spend_day') {
    return evaluateAndSyncGamification(repository, {
      checkinCreated: false,
      baseXpAdded: 0,
      today,
    });
  }

  await repository.gamification.recordCheckin({
    checkin_date: today,
    source: 'no_spend_day',
    xp_earned: XP_PER_NO_SPEND_DAY,
  });

  const baseXpAdded = existingToday
    ? Math.max(0, XP_PER_NO_SPEND_DAY - existingToday.xp_earned)
    : XP_PER_NO_SPEND_DAY;

  return evaluateAndSyncGamification(repository, {
    checkinCreated: !existingToday,
    baseXpAdded,
    today,
  });
}

export interface GamificationOverview {
  profile: GamificationProfile;
  checkins: DailyCheckin[];
  badges: BadgeWithStatus[];
  isTodayNoSpend: boolean;
  hasTodayCheckin: boolean;
  hasTodayExpense: boolean;
}

export async function fetchGamificationOverview(
  repository: INarauangRepository,
  today: string = getTodayDateString(),
): Promise<GamificationOverview> {
  const [profile, checkins, definitions, userBadges, todayExpenses] =
    await Promise.all([
      repository.gamification.getProfile(),
      repository.gamification.getCheckins(),
      repository.gamification.getBadgeDefinitions(),
      repository.gamification.getUserBadges(),
      repository.transactions.getList({
        startDate: today,
        endDate: today,
        type: 'expense',
      }),
    ]);

  const todayCheckin = checkins.find((c) => c.checkin_date === today);
  const badges = mergeBadgesWithStatus(definitions, userBadges);
  const liveStreaks = computeStreaksFromCheckins(checkins, today);

  const syncedProfile: GamificationProfile = {
    ...profile,
    current_streak: liveStreaks.currentStreak,
    longest_streak: Math.max(profile.longest_streak, liveStreaks.longestStreak),
    total_no_spend_days: liveStreaks.totalNoSpendDays,
  };

  return {
    profile: syncedProfile,
    checkins,
    badges,
    isTodayNoSpend: todayCheckin?.source === 'no_spend_day',
    hasTodayCheckin: Boolean(todayCheckin),
    hasTodayExpense: todayExpenses.length > 0,
  };
}
