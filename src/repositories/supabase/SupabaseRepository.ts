import type { SupabaseClient } from '@supabase/supabase-js';
import type { INarauangRepository } from '../../types';
import { SupabaseCategoryRepo } from './SupabaseCategoryRepo';
import { SupabaseGamificationRepo } from './SupabaseGamificationRepo';
import { SupabasePreferencesRepo } from './SupabasePreferencesRepo';
import { SupabaseTransactionRepo } from './SupabaseTransactionRepo';
import { SupabaseWalletRepo } from './SupabaseWalletRepo';

export class SupabaseRepository implements INarauangRepository {
  readonly mode = 'supabase' as const;
  readonly wallets: SupabaseWalletRepo;
  readonly categories: SupabaseCategoryRepo;
  readonly transactions: SupabaseTransactionRepo;
  readonly preferences: SupabasePreferencesRepo;
  readonly gamification: SupabaseGamificationRepo;

  constructor(client: SupabaseClient, userId: string) {
    this.wallets = new SupabaseWalletRepo(client, userId);
    this.categories = new SupabaseCategoryRepo(client, userId);
    this.transactions = new SupabaseTransactionRepo(client, userId);
    this.preferences = new SupabasePreferencesRepo(client, userId);
    this.gamification = new SupabaseGamificationRepo(client, userId);
  }
}
