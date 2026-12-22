import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  BadgeCode,
  BadgeDefinition,
  DailyCheckin,
  DateRangeFilter,
  GamificationProfile,
  IGamificationRepository,
  RecordCheckinDTO,
  UpdateGamificationProfileDTO,
  UserBadge,
} from '../../types';

interface GamificationProfileRow {
  user_id: string;
  xp: string | number;
  level: string | number;
  current_streak: string | number;
  longest_streak: string | number;
  last_checkin_date: string | null;
  total_no_spend_days: string | number;
  streak_freezes_available: string | number;
  created_at: string;
  updated_at: string;
}

interface DailyCheckinRow {
  id: string;
  user_id: string;
  checkin_date: string;
  source: DailyCheckin['source'];
  xp_earned: string | number;
  created_at: string;
}

interface BadgeDefinitionRow {
  code: BadgeCode;
  name: string;
  description: string;
  category: BadgeDefinition['category'];
  icon: string;
  xp_reward: string | number;
  sort_order: string | number;
  created_at: string;
}

interface UserBadgeRow {
  id: string;
  user_id: string;
  badge_code: BadgeCode;
  unlocked_at: string;
}

function mapProfileRow(row: GamificationProfileRow): GamificationProfile {
  return {
    user_id: row.user_id,
    xp: Number(row.xp),
    level: Number(row.level),
    current_streak: Number(row.current_streak),
    longest_streak: Number(row.longest_streak),
    last_checkin_date: row.last_checkin_date,
    total_no_spend_days: Number(row.total_no_spend_days),
    streak_freezes_available: Number(row.streak_freezes_available),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapCheckinRow(row: DailyCheckinRow): DailyCheckin {
  return {
    id: row.id,
    user_id: row.user_id,
    checkin_date: row.checkin_date,
    source: row.source,
    xp_earned: Number(row.xp_earned),
    created_at: row.created_at,
  };
}

function mapBadgeDefinitionRow(row: BadgeDefinitionRow): BadgeDefinition {
  return {
    code: row.code,
    name: row.name,
    description: row.description,
    category: row.category,
    icon: row.icon,
    xp_reward: Number(row.xp_reward),
    sort_order: Number(row.sort_order),
    created_at: row.created_at,
  };
}

function mapUserBadgeRow(row: UserBadgeRow): UserBadge {
  return {
    id: row.id,
    user_id: row.user_id,
    badge_code: row.badge_code,
    unlocked_at: row.unlocked_at,
  };
}

export class SupabaseGamificationRepo implements IGamificationRepository {
  private readonly client: SupabaseClient;
  private readonly userId: string;

  constructor(client: SupabaseClient, userId: string) {
    this.client = client;
    this.userId = userId;
  }

  async getProfile(): Promise<GamificationProfile> {
    const { data, error } = await this.client
      .from('gamification_profiles')
      .select('*')
      .eq('user_id', this.userId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    if (data) {
      return mapProfileRow(data as GamificationProfileRow);
    }

    const { data: created, error: createError } = await this.client
      .from('gamification_profiles')
      .upsert({ user_id: this.userId }, { onConflict: 'user_id' })
      .select('*')
      .single();

    if (createError) {
      throw new Error(createError.message);
    }

    return mapProfileRow(created as GamificationProfileRow);
  }

  async updateProfile(
    dto: UpdateGamificationProfileDTO,
  ): Promise<GamificationProfile> {
    const patch: Record<string, unknown> = {};

    if (dto.xp !== undefined) patch.xp = Number(dto.xp);
    if (dto.level !== undefined) patch.level = Number(dto.level);
    if (dto.current_streak !== undefined) {
      patch.current_streak = Number(dto.current_streak);
    }
    if (dto.longest_streak !== undefined) {
      patch.longest_streak = Number(dto.longest_streak);
    }
    if (dto.last_checkin_date !== undefined) {
      patch.last_checkin_date = dto.last_checkin_date;
    }
    if (dto.total_no_spend_days !== undefined) {
      patch.total_no_spend_days = Number(dto.total_no_spend_days);
    }
    if (dto.streak_freezes_available !== undefined) {
      patch.streak_freezes_available = Number(dto.streak_freezes_available);
    }

    const { data, error } = await this.client
      .from('gamification_profiles')
      .update(patch)
      .eq('user_id', this.userId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return mapProfileRow(data as GamificationProfileRow);
  }

  async getCheckins(range?: DateRangeFilter): Promise<DailyCheckin[]> {
    let query = this.client
      .from('daily_checkins')
      .select('*')
      .eq('user_id', this.userId)
      .order('checkin_date', { ascending: false });

    if (range?.startDate) {
      query = query.gte('checkin_date', range.startDate);
    }
    if (range?.endDate) {
      query = query.lte('checkin_date', range.endDate);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }

    return (data as DailyCheckinRow[]).map(mapCheckinRow);
  }

  async recordCheckin(dto: RecordCheckinDTO): Promise<DailyCheckin> {
    const { data, error } = await this.client
      .from('daily_checkins')
      .upsert(
        {
          user_id: this.userId,
          checkin_date: dto.checkin_date,
          source: dto.source,
          xp_earned: Number(dto.xp_earned),
        },
        { onConflict: 'user_id,checkin_date' },
      )
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return mapCheckinRow(data as DailyCheckinRow);
  }

  async getBadgeDefinitions(): Promise<BadgeDefinition[]> {
    const { data, error } = await this.client
      .from('badge_definitions')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return (data as BadgeDefinitionRow[]).map(mapBadgeDefinitionRow);
  }

  async getUserBadges(): Promise<UserBadge[]> {
    const { data, error } = await this.client
      .from('user_badges')
      .select('*')
      .eq('user_id', this.userId)
      .order('unlocked_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return (data as UserBadgeRow[]).map(mapUserBadgeRow);
  }

  async unlockBadge(badgeCode: BadgeCode): Promise<UserBadge> {
    const { data, error } = await this.client
      .from('user_badges')
      .upsert(
        {
          user_id: this.userId,
          badge_code: badgeCode,
        },
        { onConflict: 'user_id,badge_code' },
      )
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return mapUserBadgeRow(data as UserBadgeRow);
  }
}
