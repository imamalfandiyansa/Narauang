import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, Trophy, X } from 'lucide-react';
import { CelebrationBurst, SPRING_MODAL } from './MotionPrimitives';

export type ToastVariant = 'success' | 'badge' | 'info' | 'error';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

export interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const ICON_CONFIG: Record<
  ToastVariant,
  {
    icon: typeof CheckCircle2;
    wrapperClass: string;
  }
> = {
  success: {
    icon: CheckCircle2,
    wrapperClass: 'bg-accent-soft text-accent',
  },
  badge: {
    icon: Trophy,
    wrapperClass: 'bg-streak-soft text-streak',
  },
  info: {
    icon: Info,
    wrapperClass: 'bg-transfer-soft text-transfer',
  },
  error: {
    icon: AlertCircle,
    wrapperClass: 'bg-expense-soft text-expense',
  },
};

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div
      aria-live="polite"
      aria-label="Notifikasi"
      className="fixed z-50 top-4 inset-x-4 sm:inset-x-auto sm:right-4 sm:w-96 flex flex-col gap-2.5 pointer-events-none"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast, idx) => {
          const config = ICON_CONFIG[toast.variant];
          const Icon = config.icon;
          const isBadge = toast.variant === 'badge';

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: -12, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.94 }}
              transition={SPRING_MODAL}
              role={toast.variant === 'error' ? 'alert' : 'status'}
              className={[
                'pointer-events-auto text-primary border-[length:var(--card-border-width)] shadow-[var(--shadow-neo-hover)] rounded-xl px-4 py-3 flex items-center gap-3',
                isBadge
                  ? 'neo-card-streak'
                  : 'bg-surface border-border-strong',
              ].join(' ')}
            >
              <motion.span
                aria-hidden="true"
                initial={isBadge ? { scale: 0.65, rotate: -14 } : undefined}
                animate={
                  isBadge
                    ? { scale: [0.65, 1.2, 1], rotate: [-14, 8, 0] }
                    : undefined
                }
                transition={{ duration: 0.42 }}
                className={[
                  'relative w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
                  config.wrapperClass,
                ].join(' ')}
              >
                <Icon className="h-4 w-4" />
                {isBadge && <CelebrationBurst triggerKey={idx + 1} radius={24} />}
              </motion.span>

              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-bold text-primary leading-snug">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="text-xs text-secondary mt-0.5 leading-snug">
                    {toast.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Tutup notifikasi"
                className="w-7 h-7 rounded-lg text-muted hover:text-primary hover:bg-surface-elevated flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
