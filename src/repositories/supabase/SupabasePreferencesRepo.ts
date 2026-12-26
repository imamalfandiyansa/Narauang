import type { SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_USD_TO_IDR_RATE } from '../../lib/currency';
import { normalizeHomeWidgets } from '../../lib/homeWidgets';
import {
  DEFAULT_HOME_WIDGETS,
  type HomeWidgetConfig,
  type IPreferencesRepository,
  type UpdatePreferencesDTO,
  type UserPreferences,
} from '../../types';

interface UserPreferencesRow {
  user_id: string;
  theme: UserPreferences['theme'];
  usd_to_idr_rate: string | number;
  show_combined_balance: boolean;
  has_customized_home: boolean;
  home_widgets: HomeWidgetConfig[] | null;
  created_at: string;
  updated_at: string;
}

function mapPreferencesRow(row: UserPreferencesRow): UserPreferences {
  const hasCustomizedHome = Boolean(row.has_customized_home);
  const isUntouchedLegacyDefault =
    row.created_at === row.updated_at && !hasCustomizedHome;
  const resolvedTheme: UserPreferences['theme'] =
    isUntouchedLegacyDefault && row.theme === 'system' ? 'light' : row.theme;

  return {
    user_id: row.user_id,
    theme: resolvedTheme,
    usd_to_idr_rate: Number(row.usd_to_idr_rate) || DEFAULT_USD_TO_IDR_RATE,
    show_combined_balance: Boolean(row.show_combined_balance),
    has_customized_home: hasCustomizedHome,
    home_widgets: normalizeHomeWidgets(row.home_widgets, {
      hasCustomizedHome,
    }),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export class SupabasePreferencesRepo implements IPreferencesRepository {
  private readonly client: SupabaseClient;
  private readonly userId: string;

  constructor(client: SupabaseClient, userId: string) {
    this.client = client;
    this.userId = userId;
  }

  async get(): Promise<UserPreferences> {
    const { data, error } = await this.client
      .from('user_preferences')
      .select('*')
      .eq('user_id', this.userId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    if (data) {
      return mapPreferencesRow(data as UserPreferencesRow);
    }

    // Fallback defensif apabila baris preferensi belum terbentuk
    const { data: created, error: createError } = await this.client
      .from('user_preferences')
      .upsert(
        {
          user_id: this.userId,
          theme: 'light',
          usd_to_idr_rate: DEFAULT_USD_TO_IDR_RATE,
          show_combined_balance: false,
          has_customized_home: false,
          home_widgets: DEFAULT_HOME_WIDGETS,
        },
        { onConflict: 'user_id' },
      )
      .select('*')
      .single();

    if (createError) {
      throw new Error(createError.message);
    }

    return mapPreferencesRow(created as UserPreferencesRow);
  }

  async update(dto: UpdatePreferencesDTO): Promise<UserPreferences> {
    const patch: Record<string, unknown> = {};

    if (dto.theme !== undefined) patch.theme = dto.theme;
    if (dto.usd_to_idr_rate !== undefined) {
      const rate = Number(dto.usd_to_idr_rate);
      if (!Number.isFinite(rate) || rate <= 0) {
        throw new Error('Kurs USD ke IDR harus lebih besar dari 0.');
      }
      patch.usd_to_idr_rate = rate;
    }
    if (dto.show_combined_balance !== undefined) {
      patch.show_combined_balance = dto.show_combined_balance;
    }
    if (dto.has_customized_home !== undefined) {
      patch.has_customized_home = dto.has_customized_home;
    }
    if (dto.home_widgets !== undefined) {
      patch.home_widgets = normalizeHomeWidgets(dto.home_widgets, {
        hasCustomizedHome: true,
      });
    }

    const { data, error } = await this.client
      .from('user_preferences')
      .update(patch)
      .eq('user_id', this.userId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return mapPreferencesRow(data as UserPreferencesRow);
  }
}
