import { forwardRef, useId, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: string;
  error?: string;
  helperText?: string;
  options?: SelectOption[];
  placeholder?: string;
  selectSize?: 'sm' | 'md';
  containerClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select(
    {
      label,
      error,
      helperText,
      options,
      placeholder,
      selectSize = 'md',
      disabled,
      id,
      className = '',
      containerClassName = '',
      children,
      ...rest
    },
    ref,
  ) {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const heightClass = selectSize === 'sm' ? 'h-9 text-xs' : 'h-11 text-sm';

    return (
      <div className={['w-full', containerClassName].filter(Boolean).join(' ')}>
        {label && (
          <label
            htmlFor={selectId}
            className="block text-sm font-medium text-secondary mb-1.5"
          >
            {label}
          </label>
        )}

        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            className={[
              'w-full appearance-none rounded-xl border-[length:var(--card-border-width)] bg-input-bg pl-3.5 pr-9 outline-none transition-all cursor-pointer',
              heightClass,
              error
                ? 'border-expense text-expense focus:border-expense'
                : 'border-border-subtle text-primary focus:border-border-strong focus:shadow-[var(--shadow-neo)]',
              'disabled:bg-surface-elevated disabled:opacity-60 disabled:cursor-not-allowed',
              className,
            ]
              .filter(Boolean)
              .join(' ')}
            {...rest}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options
              ? options.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                  >
                    {opt.label}
                  </option>
                ))
              : children}
          </select>

          <ChevronDown
            className="h-4 w-4 text-muted pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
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
  },
);
