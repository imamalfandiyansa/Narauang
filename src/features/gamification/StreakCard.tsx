import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Flame, ShieldCheck, Sparkles } from 'lucide-react';
import { Badge, Button, Card, CelebrationBurst } from '../../components/ui';
import { getXpLevelProgress } from '../../services/gamificationService';
import type { GamificationProfile } from '../../types';

export interface StreakCardProps {
  profile: GamificationProfile;
  isTodayNoSpend: boolean;
  hasTodayCheckin: boolean;
  hasTodayExpense: boolean;
  isMarkingNoSpend?: boolean;
  onMarkNoSpendDay: () => void | Promise<void>;
  headerExtra?: ReactNode;
  feedbackMessage?: string | null;
  errorMessage?: string | null;
  className?: string;
}

export function StreakCard({
  profile,
  isTodayNoSpend,
  hasTodayCheckin,
  hasTodayExpense,
  isMarkingNoSpend = false,
  onMarkNoSpendDay,
  headerExtra,
  feedbackMessage,
  errorMessage,
  className = '',
}: StreakCardProps) {
  const xpInfo = getXpLevelProgress(profile.xp);
  const [celebrationTick, setCelebrationTick] = useState(0);
  const prevNoSpendRef = useRef(isTodayNoSpend);

  useEffect(() => {
    if (!prevNoSpendRef.current && isTodayNoSpend) {
      setCelebrationTick((prev) => prev + 1);
    }
    prevNoSpendRef.current = isTodayNoSpend;
  }, [isTodayNoSpend]);

  return (
    <Card
      variant="streak"
      className={['space-y-4', className].filter(Boolean).join(' ')}
    >
      {/* Header: Streak & Level */}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <motion.div
              animate={
                celebrationTick > 0
                  ? { scale: [1, 1.18, 0.96, 1], rotate: [0, -8, 6, 0] }
                  : undefined
              }
              transition={{ duration: 0.45 }}
              className="relative w-12 h-12 rounded-xl bg-streak-soft text-streak border border-streak/35 flex items-center justify-center shrink-0"
            >
              <Flame className="h-6 w-6" aria-hidden="true" />
              <CelebrationBurst triggerKey={celebrationTick} radius={30} />
            </motion.div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Streak Harian
              </p>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-2xl sm:text-3xl font-extrabold font-numeric text-primary leading-none">
                  {profile.current_streak}
                </span>
                <span className="text-xs sm:text-sm font-semibold text-secondary">
                  hari
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <Badge variant="streak" className="font-numeric">
              Level {xpInfo.level}
            </Badge>
            {headerExtra}
          </div>
        </div>

        {/* XP Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-numeric">
            <span className="font-semibold text-secondary">
              Total {profile.xp} XP
            </span>
            <span className="font-medium text-muted">
              {xpInfo.currentLevelXp} / {xpInfo.nextLevelXp} XP ke Lv.{' '}
              {xpInfo.level + 1}
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={xpInfo.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progres XP menuju level berikutnya"
            className="h-2.5 w-full rounded-full bg-surface-elevated border border-border-strong overflow-hidden"
          >
            <motion.div
              className="h-full bg-streak rounded-full"
              initial={false}
              animate={{ width: `${Math.max(4, xpInfo.progressPercent)}%` }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-muted font-numeric pt-0.5">
            <span>Terpanjang: {profile.longest_streak} hari</span>
            <span>No-Spend: {profile.total_no_spend_days}x</span>
          </div>
        </div>
      </div>

      {/* Notifikasi Aksi */}
      {feedbackMessage && (
        <div
          role="status"
          className="rounded-xl bg-accent-soft border border-accent/35 px-3 py-2 text-xs font-medium text-primary"
        >
          {feedbackMessage}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl bg-expense-soft border border-expense/40 px-3 py-2 text-xs font-medium text-expense"
        >
          {errorMessage}
        </div>
      )}

      {/* Tombol No-Spend Day */}
      <div className="space-y-1.5">
        {isTodayNoSpend ? (
          <motion.div
            initial={{ scale: 0.96, opacity: 0.85 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="w-full h-11 px-4 rounded-xl bg-accent-soft text-accent border-[length:var(--card-border-width)] border-accent flex items-center justify-center gap-2 text-sm font-semibold"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>No-Spend Day Hari Ini Tercatat</span>
          </motion.div>
        ) : hasTodayExpense ? (
          <Button
            variant="secondary"
            size="md"
            fullWidth
            disabled
            leftIcon={<ShieldCheck className="h-4 w-4" />}
          >
            Sudah Ada Pengeluaran Hari Ini
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="md"
            fullWidth
            isLoading={isMarkingNoSpend}
            onClick={() => void onMarkNoSpendDay()}
            leftIcon={<Sparkles className="h-4 w-4 text-streak" />}
            className="bg-streak-soft hover:bg-streak-soft/80 text-primary"
          >
            Klaim No-Spend Day (+20 XP)
          </Button>
        )}

        <p className="text-[11px] text-muted text-center">
          {isTodayNoSpend
            ? 'Hebat! Disiplin hari tanpa pengeluaran terjaga.'
            : hasTodayCheckin
              ? 'Check-in harianmu sudah tercatat hari ini.'
              : 'Catat transaksi atau klaim No-Spend Day untuk menjaga streak.'}
        </p>
      </div>
    </Card>
  );
}
