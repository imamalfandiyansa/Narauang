import type { SupabaseClient } from '@supabase/supabase-js';
import type { INarauangRepository } from '../../types';
import { SupabaseCategoryRepo } from './SupabaseCategoryRepo';
import { SupabaseDebtRepo } from './SupabaseDebtRepo';
import { SupabaseGamificationRepo } from './SupabaseGamificationRepo';
import { SupabasePreferencesRepo } from './SupabasePreferencesRepo';
import { SupabaseSubscriptionRepo } from './SupabaseSubscriptionRepo';
import { SupabaseTransactionRepo } from './SupabaseTransactionRepo';
import { SupabaseWalletRepo } from './SupabaseWalletRepo';

export class SupabaseRepository implements INarauangRepository {
  readonly mode = 'supabase' as const;
  private readonly client: SupabaseClient;
  readonly wallets: SupabaseWalletRepo;
  readonly categories: SupabaseCategoryRepo;
  readonly transactions: SupabaseTransactionRepo;
  readonly preferences: SupabasePreferencesRepo;
  readonly gamification: SupabaseGamificationRepo;
  readonly debts: SupabaseDebtRepo;
  readonly subscriptions: SupabaseSubscriptionRepo;

  constructor(client: SupabaseClient, userId: string) {
    this.client = client;
    this.wallets = new SupabaseWalletRepo(client, userId);
    this.categories = new SupabaseCategoryRepo(client, userId);
    this.transactions = new SupabaseTransactionRepo(client, userId);
    this.preferences = new SupabasePreferencesRepo(client, userId);
    this.gamification = new SupabaseGamificationRepo(client, userId);
    this.debts = new SupabaseDebtRepo(client, userId);
    this.subscriptions = new SupabaseSubscriptionRepo(client, userId);
  }

  async resetAccountData(): Promise<void> {
    const { error } = await this.client.rpc('reset_my_account_data');
    if (error) {
      throw new Error(error.message);
    }
  }
}
