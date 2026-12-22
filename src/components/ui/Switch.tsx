import { useId } from 'react';

export interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  description?: string;
  id?: string;
  className?: string;
}

export function Switch({
  checked,
  onCheckedChange,
  disabled = false,
  label,
  description,
  id,
  className = '',
}: SwitchProps) {
  const generatedId = useId();
  const switchId = id ?? generatedId;

  const toggleControl = (
    <button
      id={switchId}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => {
        if (!disabled) {
          onCheckedChange(!checked);
        }
      }}
      className={[
        'w-11 h-6 rounded-full border-[1.5px] border-border-strong p-0.5 inline-flex items-center shrink-0 transition-colors cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        checked ? 'bg-accent' : 'bg-surface-elevated',
        !label && !description ? className : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span
        aria-hidden="true"
        className={[
          'w-4 h-4 rounded-full bg-surface border-[1.5px] border-border-strong transition-transform duration-150',
          checked ? 'translate-x-5' : 'translate-x-0',
        ].join(' ')}
      />
    </button>
  );

  if (!label && !description) {
    return toggleControl;
  }

  return (
    <div
      className={['flex items-center justify-between gap-3', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="min-w-0">
        {label && (
          <label
            htmlFor={switchId}
            className={[
              'block text-sm font-medium text-primary',
              disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
            ].join(' ')}
          >
            {label}
          </label>
        )}
        {description && (
          <p className="text-xs font-medium text-muted mt-0.5">{description}</p>
        )}
      </div>
      {toggleControl}
    </div>
  );
}
