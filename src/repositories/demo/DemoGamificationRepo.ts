import { DEMO_USER_ID } from '../../lib/demoSeed';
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
import {
  generateDemoId,
  loadDemoDatabase,
  saveDemoDatabase,
} from './DemoStorage';

export class DemoGamificationRepo implements IGamificationRepository {
  async getProfile(): Promise<GamificationProfile> {
    const db = loadDemoDatabase();
    return { ...db.gamificationProfile };
  }

  async updateProfile(
    dto: UpdateGamificationProfileDTO,
  ): Promise<GamificationProfile> {
    const db = loadDemoDatabase();
    const existing = db.gamificationProfile;

    const updated: GamificationProfile = {
      ...existing,
      xp: dto.xp !== undefined ? Math.max(0, Number(dto.xp)) : existing.xp,
      level:
        dto.level !== undefined
          ? Math.max(1, Number(dto.level))
          : existing.level,
      current_streak:
        dto.current_streak !== undefined
          ? Math.max(0, Number(dto.current_streak))
          : existing.current_streak,
      longest_streak:
        dto.longest_streak !== undefined
          ? Math.max(0, Number(dto.longest_streak))
          : existing.longest_streak,
      last_checkin_date:
        dto.last_checkin_date !== undefined
          ? dto.last_checkin_date
          : existing.last_checkin_date,
      total_no_spend_days:
        dto.total_no_spend_days !== undefined
          ? Math.max(0, Number(dto.total_no_spend_days))
          : existing.total_no_spend_days,
      streak_freezes_available:
        dto.streak_freezes_available !== undefined
          ? Math.max(0, Number(dto.streak_freezes_available))
          : existing.streak_freezes_available,
      updated_at: new Date().toISOString(),
    };

    db.gamificationProfile = updated;
    saveDemoDatabase(db);
    return updated;
  }

  async getCheckins(range?: DateRangeFilter): Promise<DailyCheckin[]> {
    const db = loadDemoDatabase();
    let list = db.dailyCheckins.slice();

    if (range?.startDate) {
      list = list.filter((c) => c.checkin_date >= range.startDate!);
    }
    if (range?.endDate) {
      list = list.filter((c) => c.checkin_date <= range.endDate!);
    }

    return list.sort((a, b) => b.checkin_date.localeCompare(a.checkin_date));
  }

  async recordCheckin(dto: RecordCheckinDTO): Promise<DailyCheckin> {
    const db = loadDemoDatabase();
    const existingIndex = db.dailyCheckins.findIndex(
      (c) => c.checkin_date === dto.checkin_date,
    );

    if (existingIndex !== -1) {
      const updated: DailyCheckin = {
        ...db.dailyCheckins[existingIndex],
        source: dto.source,
        xp_earned: Math.max(0, Number(dto.xp_earned)),
      };
      db.dailyCheckins[existingIndex] = updated;
      saveDemoDatabase(db);
      return updated;
    }

    const created: DailyCheckin = {
      id: generateDemoId('checkin'),
      user_id: DEMO_USER_ID,
      checkin_date: dto.checkin_date,
      source: dto.source,
      xp_earned: Math.max(0, Number(dto.xp_earned)),
      created_at: new Date().toISOString(),
    };

    db.dailyCheckins.push(created);
    saveDemoDatabase(db);
    return created;
  }

  async getBadgeDefinitions(): Promise<BadgeDefinition[]> {
    const db = loadDemoDatabase();
    return db.badgeDefinitions
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  async getUserBadges(): Promise<UserBadge[]> {
    const db = loadDemoDatabase();
    return db.userBadges
      .slice()
      .sort((a, b) => b.unlocked_at.localeCompare(a.unlocked_at));
  }

  async unlockBadge(badgeCode: BadgeCode): Promise<UserBadge> {
    const db = loadDemoDatabase();
    const existing = db.userBadges.find((ub) => ub.badge_code === badgeCode);
    if (existing) {
      return existing;
    }

    const created: UserBadge = {
      id: generateDemoId('ub'),
      user_id: DEMO_USER_ID,
      badge_code: badgeCode,
      unlocked_at: new Date().toISOString(),
    };

    db.userBadges.push(created);
    saveDemoDatabase(db);
    return created;
  }
}
