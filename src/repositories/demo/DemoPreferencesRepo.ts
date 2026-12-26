import { normalizeHomeWidgets } from '../../lib/homeWidgets';
import type {
  IPreferencesRepository,
  UpdatePreferencesDTO,
  UserPreferences,
} from '../../types';
import { loadDemoDatabase, saveDemoDatabase } from './DemoStorage';

export class DemoPreferencesRepo implements IPreferencesRepository {
  async get(): Promise<UserPreferences> {
    const db = loadDemoDatabase();
    return {
      ...db.preferences,
      home_widgets: normalizeHomeWidgets(db.preferences.home_widgets, {
        hasCustomizedHome: db.preferences.has_customized_home,
      }),
    };
  }

  async update(dto: UpdatePreferencesDTO): Promise<UserPreferences> {
    const db = loadDemoDatabase();
    const existing = db.preferences;

    const nextRate =
      dto.usd_to_idr_rate !== undefined
        ? Number(dto.usd_to_idr_rate)
        : existing.usd_to_idr_rate;

    if (!Number.isFinite(nextRate) || nextRate <= 0) {
      throw new Error('Kurs USD ke IDR harus lebih besar dari 0.');
    }

    const updated: UserPreferences = {
      ...existing,
      theme: dto.theme ?? existing.theme,
      usd_to_idr_rate: nextRate,
      show_combined_balance:
        dto.show_combined_balance ?? existing.show_combined_balance,
      has_customized_home:
        dto.has_customized_home ?? existing.has_customized_home,
      home_widgets: dto.home_widgets
        ? normalizeHomeWidgets(dto.home_widgets, { hasCustomizedHome: true })
        : normalizeHomeWidgets(existing.home_widgets, {
            hasCustomizedHome:
              dto.has_customized_home ?? existing.has_customized_home,
          }),
      updated_at: new Date().toISOString(),
    };

    db.preferences = updated;
    saveDemoDatabase(db);
    return updated;
  }
}
