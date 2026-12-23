import { useMemo, useState } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import {
  Badge,
  Card,
  CardDescription,
  CardTitle,
  CategoryIcon,
} from '../../components/ui';
import { formatDisplayDate } from '../../lib/date';
import type { BadgeCategory, BadgeWithStatus } from '../../types';

export interface BadgeGridProps {
  badges: BadgeWithStatus[];
}

type BadgeFilter = 'all' | BadgeCategory;

const FILTER_TABS: { value: BadgeFilter; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'consistency', label: 'Konsistensi' },
  { value: 'discipline', label: 'Disiplin' },
  { value: 'exploration', label: 'Eksplorasi' },
];

const CATEGORY_LABELS: Record<BadgeCategory, string> = {
  consistency: 'Konsistensi',
  discipline: 'Disiplin',
  exploration: 'Eksplorasi',
};

const CATEGORY_COLORS: Record<BadgeCategory, string> = {
  consistency: '#D97706',
  discipline: '#0E7C52',
  exploration: '#2563EB',
};

export function BadgeGrid({ badges }: BadgeGridProps) {
  const [filter, setFilter] = useState<BadgeFilter>('all');

  const visibleBadges = useMemo(() => {
    if (filter === 'all') return badges;
    return badges.filter((b) => b.category === filter);
  }, [badges, filter]);

  const unlockedCount = useMemo(
    () => badges.filter((b) => b.unlocked).length,
    [badges],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter kategori badge"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-surface-elevated border border-border-subtle"
        >
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.value;
            return (
              <button
                key={tab.value}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setFilter(tab.value)}
                className={[
                  'px-3.5 py-1 rounded-full text-xs transition-all cursor-pointer',
                  active
                    ? 'bg-surface text-primary border-[1.5px] border-border-strong shadow-[var(--shadow-neo)] font-semibold'
                    : 'text-secondary hover:text-primary font-medium border-[1.5px] border-transparent',
                ].join(' ')}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <Badge variant="streak" className="font-numeric">
          {unlockedCount} / {badges.length} Terbuka
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {visibleBadges.map((badge) => {
          const accentColor = badge.unlocked
            ? CATEGORY_COLORS[badge.category]
            : '#64748B';

          return (
            <Card
              key={badge.code}
              variant={badge.unlocked ? 'default' : 'subtle'}
              className={[
                'flex flex-col justify-between transition-opacity',
                badge.unlocked ? '' : 'opacity-75',
              ].join(' ')}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <CategoryIcon
                    iconName={badge.icon}
                    color={accentColor}
                    size="md"
                  />

                  <Badge
                    variant={badge.unlocked ? 'streak' : 'neutral'}
                    className="font-numeric text-[11px]"
                  >
                    +{badge.xp_reward} XP
                  </Badge>
                </div>

                <CardTitle className="text-sm sm:text-base">
                  {badge.name}
                </CardTitle>
                <CardDescription className="mt-1 leading-relaxed">
                  {badge.description}
                </CardDescription>
              </div>

              <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-muted">
                  {CATEGORY_LABELS[badge.category]}
                </span>

                {badge.unlocked ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-accent font-numeric">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {badge.unlocked_at
                      ? formatDisplayDate(badge.unlocked_at.slice(0, 10))
                      : 'Terbuka'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-medium text-muted">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Terkunci
                  </span>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
