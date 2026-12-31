import type { HTMLAttributes, ReactNode } from 'react';

export type BadgeVariant =
  | 'neutral'
  | 'income'
  | 'expense'
  | 'transfer'
  | 'streak'
  | 'debt'
  | 'subscription'
  | 'accent';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  mono?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-elevated text-secondary border border-border-subtle',
  income: 'bg-income-soft text-income',
  expense: 'bg-expense-soft text-expense',
  transfer: 'bg-transfer-soft text-transfer',
  streak: 'bg-streak-soft text-streak border border-streak/40',
  debt: 'bg-debt-soft text-debt border border-debt/35',
  subscription:
    'bg-subscription-soft text-subscription border border-subscription/35',
  accent: 'bg-accent-soft text-accent border border-accent/30',
};

export function Badge({
  variant = 'neutral',
  mono = false,
  className = '',
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={[
        'rounded-full px-2.5 py-0.5 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap',
        VARIANT_CLASSES[variant],
        mono ? 'font-mono text-[11px] uppercase tracking-wider' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </span>
  );
}
