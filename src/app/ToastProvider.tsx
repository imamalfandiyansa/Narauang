import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ToastContainer,
  type ToastItem,
  type ToastVariant,
} from '../components/ui';

export interface ShowToastOptions {
  title: string;
  description?: string;
  variant?: ToastVariant;
  durationMs?: number;
}

export interface ToastContextValue {
  showToast: (options: ShowToastOptions) => void;
  showBadgeToast: (badgeName: string, xpReward: number) => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_DURATION_MS = 3500;
const BADGE_DURATION_MS = 4500;

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timerId = timersRef.current.get(id);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({
      title,
      description,
      variant = 'success',
      durationMs = DEFAULT_DURATION_MS,
    }: ShowToastOptions) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);

      const timerId = window.setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, durationMs);

      timersRef.current.set(id, timerId);
    },
    [],
  );

  const showBadgeToast = useCallback(
    (badgeName: string, xpReward: number) => {
      showToast({
        title: `Badge Terbuka: ${badgeName}`,
        description: `Selamat! Kamu mendapatkan +${xpReward} XP.`,
        variant: 'badge',
        durationMs: BADGE_DURATION_MS,
      });
    },
    [showToast],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timerId of timers.values()) {
        window.clearTimeout(timerId);
      }
      timers.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      showToast,
      showBadgeToast,
      dismissToast,
    }),
    [showToast, showBadgeToast, dismissToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast harus dipanggil di dalam ToastProvider');
  }
  return context;
}
