import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
} from 'react';
import type { CurrencyCode } from '../../types';
import { Input } from './Input';

export interface CurrencyInputProps {
  currency: CurrencyCode;
  value: number | null;
  onValueChange: (nextValue: number | null) => void;
  label?: string;
  error?: string;
  helperText?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  autoFocus?: boolean;
  allowNegative?: boolean;
  id?: string;
  containerClassName?: string;
  className?: string;
  'aria-label'?: string;
}

function addThousandSeparators(intDigits: string, separator: '.' | ','): string {
  if (!intDigits) return '';
  const normalized = intDigits.replace(/^0+(?=\d)/, '');
  return normalized.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/**
 * Memformat angka murni menjadi teks input dengan pemisah ribuan otomatis:
 * - IDR: pemisah titik ribuan (mis. 10.000.000)
 * - USD: pemisah koma ribuan + desimal titik (mis. 1,250.50)
 */
export function formatCurrencyInputNumber(
  value: number | null,
  currency: CurrencyCode,
): string {
  if (value === null || !Number.isFinite(value)) return '';
  const isNeg = value < 0;
  const abs = Math.abs(value);
  const sign = isNeg ? '-' : '';

  if (currency === 'IDR') {
    const roundedInt = Math.round(abs);
    return `${sign}${addThousandSeparators(String(roundedInt), '.')}`;
  }

  // USD: maksimal 2 digit desimal tanpa memaksa .00 saat mengetik
  const fixed = Number(abs.toFixed(2));
  const [intPart, decPart] = String(fixed).split('.');
  const formattedInt = addThousandSeparators(intPart ?? '0', ',');
  return decPart !== undefined
    ? `${sign}${formattedInt}.${decPart}`
    : `${sign}${formattedInt}`;
}

/**
 * Mem-parsing teks input mentah menjadi pasangan { display, numericValue }
 * sambil mempertahankan karakter ketikan antara seperti "1,250." atau "1,250.50".
 */
export function sanitizeAndFormatCurrencyText(
  rawText: string,
  currency: CurrencyCode,
  allowNegative: boolean = false,
): { display: string; numericValue: number | null } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { display: '', numericValue: null };
  }

  const isNegative = allowNegative && trimmed.startsWith('-');
  const sign = isNegative ? '-' : '';

  if (currency === 'IDR') {
    const digits = trimmed.replace(/\D/g, '');
    if (!digits) {
      return { display: isNegative ? '-' : '', numericValue: null };
    }
    const formatted = `${sign}${addThousandSeparators(digits, '.')}`;
    const parsed = Number(`${sign}${digits}`);
    return {
      display: formatted,
      numericValue: Number.isFinite(parsed) ? parsed : null,
    };
  }

  // USD: angka + maksimal satu titik desimal + maksimal 2 angka di belakang koma
  const cleaned = trimmed.replace(/[^0-9.]/g, '');
  if (!cleaned) {
    return { display: isNegative ? '-' : '', numericValue: null };
  }

  const firstDotIndex = cleaned.indexOf('.');
  let intDigits = '';
  let decDigits: string | null = null;

  if (firstDotIndex === -1) {
    intDigits = cleaned;
  } else {
    intDigits = cleaned.slice(0, firstDotIndex);
    decDigits = cleaned
      .slice(firstDotIndex + 1)
      .replace(/\./g, '')
      .slice(0, 2);
  }

  if (!intDigits && decDigits === null) {
    return { display: sign, numericValue: null };
  }

  const safeInt = intDigits ? addThousandSeparators(intDigits, ',') : '0';
  const display =
    decDigits !== null ? `${sign}${safeInt}.${decDigits}` : `${sign}${safeInt}`;

  const rawNumericStr =
    decDigits !== null
      ? `${sign}${intDigits || '0'}.${decDigits}`
      : `${sign}${intDigits}`;
  const parsed = Number(rawNumericStr);

  return {
    display,
    numericValue: Number.isFinite(parsed) ? parsed : null,
  };
}

function countSignificantChars(text: string, currency: CurrencyCode): number {
  const regex = currency === 'USD' ? /[0-9.-]/g : /[0-9-]/g;
  return (text.match(regex) ?? []).length;
}

function findCaretPositionBySignificantCount(
  formattedText: string,
  targetCount: number,
  currency: CurrencyCode,
): number {
  if (targetCount <= 0) return 0;
  const isSignificant = (ch: string) =>
    currency === 'USD' ? /[0-9.-]/.test(ch) : /[0-9-]/.test(ch);

  let seen = 0;
  for (let i = 0; i < formattedText.length; i += 1) {
    if (isSignificant(formattedText[i])) {
      seen += 1;
      if (seen === targetCount) {
        return i + 1;
      }
    }
  }
  return formattedText.length;
}

export const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(
  function CurrencyInput(
    {
      currency,
      value,
      onValueChange,
      label,
      error,
      helperText,
      placeholder,
      disabled = false,
      required = false,
      autoFocus = false,
      allowNegative = false,
      id,
      containerClassName,
      className,
      'aria-label': ariaLabel,
    },
    forwardedRef,
  ) {
    const innerRef = useRef<HTMLInputElement | null>(null);
    const [displayText, setDisplayText] = useState<string>(() =>
      formatCurrencyInputNumber(value, currency),
    );
    const lastEmittedValueRef = useRef<number | null>(value);
    const lastCurrencyRef = useRef<CurrencyCode>(currency);

    // Sinkronkan ketika prop value atau currency berubah dari luar (mis. auto-fill kurs / preset / edit)
    useEffect(() => {
      const currencyChanged = lastCurrencyRef.current !== currency;
      const valueChangedExternally = value !== lastEmittedValueRef.current;

      if (currencyChanged || valueChangedExternally) {
        lastCurrencyRef.current = currency;
        lastEmittedValueRef.current = value;
        setDisplayText(formatCurrencyInputNumber(value, currency));
      }
    }, [value, currency]);

    const setCombinedRef = (node: HTMLInputElement | null) => {
      innerRef.current = node;
      if (typeof forwardedRef === 'function') {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    };

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
      const raw = event.target.value;
      const caretBefore = event.target.selectionStart ?? raw.length;
      const significantBefore = countSignificantChars(
        raw.slice(0, caretBefore),
        currency,
      );

      const { display, numericValue } = sanitizeAndFormatCurrencyText(
        raw,
        currency,
        allowNegative,
      );

      setDisplayText(display);
      lastEmittedValueRef.current = numericValue;
      onValueChange(numericValue);

      const nextCaret = findCaretPositionBySignificantCount(
        display,
        significantBefore,
        currency,
      );
      window.requestAnimationFrame(() => {
        const inputEl = innerRef.current;
        if (inputEl && document.activeElement === inputEl) {
          inputEl.setSelectionRange(nextCaret, nextCaret);
        }
      });
    };

    const handleBlur = (_event: FocusEvent<HTMLInputElement>) => {
      if (lastEmittedValueRef.current === null) {
        setDisplayText('');
        return;
      }
      setDisplayText(
        formatCurrencyInputNumber(lastEmittedValueRef.current, currency),
      );
    };

    const prefix = currency === 'USD' ? '$' : 'Rp';
    const resolvedPlaceholder =
      placeholder ?? (currency === 'USD' ? '0.00' : '0');

    return (
      <Input
        ref={setCombinedRef}
        id={id}
        type="text"
        inputMode={currency === 'USD' ? 'decimal' : 'numeric'}
        autoComplete="off"
        label={label}
        error={error}
        helperText={helperText}
        leftAddon={prefix}
        placeholder={resolvedPlaceholder}
        disabled={disabled}
        required={required}
        autoFocus={autoFocus}
        numeric
        value={displayText}
        onChange={handleChange}
        onBlur={handleBlur}
        containerClassName={containerClassName}
        className={className}
        aria-label={ariaLabel}
      />
    );
  },
);
