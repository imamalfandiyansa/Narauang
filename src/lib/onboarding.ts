import type { AuthMode } from '../types';

const ONBOARDING_STORAGE_PREFIX = 'narauang_onboarding_done_v1';

function buildOnboardingKey(userId: string, mode: AuthMode): string {
  return `${ONBOARDING_STORAGE_PREFIX}:${mode}:${userId}`;
}

export function hasCompletedOnboarding(
  userId: string,
  mode: AuthMode,
): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(buildOnboardingKey(userId, mode)) === '1';
  } catch {
    return false;
  }
}

export function markOnboardingCompleted(userId: string, mode: AuthMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(buildOnboardingKey(userId, mode), '1');
  } catch {
    // Ignore storage write errors
  }
}
