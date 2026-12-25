import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export const SPRING_SNAPPY = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 32,
  mass: 0.7,
};

export const SPRING_MODAL = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 30,
  mass: 0.75,
};

export const SPRING_CAROUSEL = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 34,
  mass: 0.85,
};

export const EASE_OUT_FAST = [0.22, 1, 0.36, 1] as const;

export function PageTransition({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: EASE_OUT_FAST }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  index = 0,
  className = '',
}: {
  children: ReactNode;
  index?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.24,
        delay: Math.min(index * 0.045, 0.28),
        ease: EASE_OUT_FAST,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const BURST_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const;

export function CelebrationBurst({
  triggerKey,
  radius = 28,
}: {
  triggerKey: number;
  radius?: number;
}) {
  return (
    <AnimatePresence>
      {triggerKey > 0 && (
        <span
          key={triggerKey}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
        >
          {BURST_ANGLES.map((angle, idx) => {
            const rad = (angle * Math.PI) / 180;
            const x = Math.cos(rad) * radius;
            const y = Math.sin(rad) * radius;
            const isEmerald = idx % 2 === 0;
            return (
              <motion.span
                key={angle}
                initial={{ opacity: 1, x: 0, y: 0, scale: 0.4 }}
                animate={{ opacity: 0, x, y, scale: [0.4, 1.15, 0.3] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.62, ease: EASE_OUT_FAST }}
                className="absolute w-1.5 h-1.5 rounded-full"
                style={{
                  backgroundColor: isEmerald
                    ? 'var(--semantic-streak)'
                    : 'var(--accent-primary)',
                }}
              />
            );
          })}
        </span>
      )}
    </AnimatePresence>
  );
}
