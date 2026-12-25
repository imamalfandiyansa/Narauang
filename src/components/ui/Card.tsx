import type { HTMLAttributes, ReactNode } from 'react';

export type CardVariant =
  | 'default'
  | 'subtle'
  | 'accent'
  | 'streak'
  | 'analytics'
  | 'danger';
export type CardPadding = 'none' | 'sm' | 'md';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: CardPadding;
  interactive?: boolean;
  children?: ReactNode;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default: 'neo-card',
  subtle: 'neo-card-subtle',
  accent: 'neo-card-hero',
  streak: 'neo-card-streak',
  analytics: 'neo-card-analytics',
  danger: 'neo-card-danger',
};

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: '',
  sm: 'p-3.5 sm:p-4',
  md: 'p-4 sm:p-5',
};

export function Card({
  variant = 'default',
  padding = 'md',
  interactive = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        VARIANT_CLASSES[variant],
        PADDING_CLASSES[padding],
        interactive
          ? 'neo-interactive cursor-pointer hover:-translate-y-0.5 active:scale-[0.985]'
          : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className = '',
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={['flex items-center justify-between gap-3 mb-3', className]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  className = '',
  children,
  ...rest
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={['text-base font-bold leading-snug tracking-tight', className]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </h3>
  );
}

export function CardDescription({
  className = '',
  children,
  ...rest
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={['text-xs font-medium text-muted', className]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </p>
  );
}
