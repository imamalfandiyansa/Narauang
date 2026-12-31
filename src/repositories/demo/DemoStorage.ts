import {
  createCleanDemoAccountData,
  createDefaultDemoSubscriptions,
  createDemoSeedData,
  type DemoDatabaseState,
} from '../../lib/demoSeed';

export const DEMO_STORAGE_KEY = 'narauang_demo_v1';

let memoryFallback: DemoDatabaseState | null = null;

function isValidDemoState(data: unknown): data is DemoDatabaseState {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<DemoDatabaseState>;
  return (
    candidate.version === 1 &&
    Array.isArray(candidate.wallets) &&
    Array.isArray(candidate.categories) &&
    Array.isArray(candidate.transactions) &&
    Boolean(candidate.preferences) &&
    Boolean(candidate.gamificationProfile) &&
    Array.isArray(candidate.dailyCheckins) &&
    Array.isArray(candidate.badgeDefinitions) &&
    Array.isArray(candidate.userBadges)
  );
}

export function generateDemoId(prefix: string = 'demo'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function loadDemoDatabase(): DemoDatabaseState {
  if (typeof window === 'undefined') {
    if (!memoryFallback) {
      memoryFallback = createDemoSeedData();
    }
    return structuredClone(memoryFallback);
  }

  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidDemoState(parsed)) {
        // Migrasi halus untuk state demo lama yang belum memiliki array debts, debt_payments, atau subscriptions
        if (!Array.isArray(parsed.debts)) {
          parsed.debts = [];
        }
        if (!Array.isArray(parsed.debt_payments)) {
          parsed.debt_payments = [];
        }
        if (!Array.isArray(parsed.subscriptions)) {
          const hasSeededDemoData =
            parsed.transactions.length > 0 || parsed.debts.length > 0;
          parsed.subscriptions = hasSeededDemoData
            ? createDefaultDemoSubscriptions(
                undefined,
                undefined,
                parsed.wallets,
                parsed.categories,
              )
            : [];
          saveDemoDatabase(parsed);
        }
        return parsed;
      }
    }
  } catch {
    // Jika korup atau gagal dibaca, buat ulang dari seed awal
  }

  const seeded = createDemoSeedData();
  saveDemoDatabase(seeded);
  return seeded;
}

export function saveDemoDatabase(state: DemoDatabaseState): void {
  if (typeof window === 'undefined') {
    memoryFallback = structuredClone(state);
    return;
  }

  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    memoryFallback = structuredClone(state);
  }
}

export function resetDemoDatabase(): DemoDatabaseState {
  const seeded = createDemoSeedData();
  saveDemoDatabase(seeded);
  return seeded;
}

export function resetDemoToCleanAccount(): DemoDatabaseState {
  const clean = createCleanDemoAccountData();
  saveDemoDatabase(clean);
  return clean;
}
