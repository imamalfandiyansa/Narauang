import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { GamificationOverview } from '../../../services/gamificationService';
import { StreakCard } from '../../gamification/StreakCard';

export interface GamificationStreakWidgetProps {
  overview: GamificationOverview;
  isMarkingNoSpend: boolean;
  onMarkNoSpendDay: () => void | Promise<void>;
  feedbackMessage?: string | null;
  errorMessage?: string | null;
}

export function GamificationStreakWidget({
  overview,
  isMarkingNoSpend,
  onMarkNoSpendDay,
  feedbackMessage,
  errorMessage,
}: GamificationStreakWidgetProps) {
  return (
    <StreakCard
      profile={overview.profile}
      isTodayNoSpend={overview.isTodayNoSpend}
      hasTodayCheckin={overview.hasTodayCheckin}
      hasTodayExpense={overview.hasTodayExpense}
      isMarkingNoSpend={isMarkingNoSpend}
      onMarkNoSpendDay={onMarkNoSpendDay}
      feedbackMessage={feedbackMessage}
      errorMessage={errorMessage}
      headerExtra={
        <Link
          to="/profile"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline"
        >
          <span>Profil &amp; Badge</span>
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      }
    />
  );
}
