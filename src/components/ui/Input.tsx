import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftAddon?: ReactNode;
  rightAddon?: ReactNode;
  numeric?: boolean;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    error,
    helperText,
    leftAddon,
    rightAddon,
    numeric = false,
    disabled,
    id,
    className = '',
    containerClassName = '',
    ...rest
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className={['w-full', containerClassName].filter(Boolean).join(' ')}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-secondary mb-1.5"
        >
          {label}
        </label>
      )}

      <div
        className={[
          'flex items-center h-11 w-full rounded-xl border-[length:var(--card-border-width)] bg-input-bg transition-all',
          disabled
            ? 'bg-surface-elevated opacity-60 cursor-not-allowed border-border-subtle'
            : error
              ? 'border-expense focus-within:border-expense'
              : 'border-border-subtle focus-within:border-border-strong focus-within:shadow-[var(--shadow-neo)]',
        ].join(' ')}
      >
        {leftAddon && (
          <span className="pl-3.5 pr-1 text-sm font-semibold text-muted select-none shrink-0 flex items-center">
            {leftAddon}
          </span>
        )}

        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className={[
            'w-full h-full bg-transparent outline-none placeholder:text-muted disabled:cursor-not-allowed',
            leftAddon ? 'pl-1.5' : 'pl-3.5',
            rightAddon ? 'pr-1.5' : 'pr-3.5',
            error ? 'text-expense' : 'text-primary',
            numeric ? 'font-numeric font-semibold text-base' : 'text-sm',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...rest}
        />

        {rightAddon && (
          <span className="pr-3.5 pl-1 text-sm text-muted select-none shrink-0 flex items-center">
            {rightAddon}
          </span>
        )}
      </div>

      {error ? (
        <p className="text-xs font-medium text-expense mt-1">{error}</p>
      ) : (
        helperText && (
          <p className="text-xs font-medium text-muted mt-1">{helperText}</p>
        )
      )}
    </div>
  );
});
