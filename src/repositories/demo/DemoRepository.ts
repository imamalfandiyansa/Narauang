import type { INarauangRepository } from '../../types';
import { DemoCategoryRepo } from './DemoCategoryRepo';
import { DemoDebtRepo } from './DemoDebtRepo';
import { DemoGamificationRepo } from './DemoGamificationRepo';
import { DemoPreferencesRepo } from './DemoPreferencesRepo';
import { resetDemoDatabase, resetDemoToCleanAccount } from './DemoStorage';
import { DemoTransactionRepo } from './DemoTransactionRepo';
import { DemoWalletRepo } from './DemoWalletRepo';

export class DemoRepository implements INarauangRepository {
  readonly mode = 'demo' as const;
  readonly wallets = new DemoWalletRepo();
  readonly categories = new DemoCategoryRepo();
  readonly transactions = new DemoTransactionRepo();
  readonly preferences = new DemoPreferencesRepo();
  readonly gamification = new DemoGamificationRepo();
  readonly debts = new DemoDebtRepo();

  async resetAccountData(): Promise<void> {
    resetDemoToCleanAccount();
  }

  async resetDemoData(): Promise<void> {
    resetDemoDatabase();
  }
}
