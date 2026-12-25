import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Button } from './Button';
import { SPRING_MODAL } from './MotionPrimitives';

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  closeOnBackdrop?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

export function Drawer({
  isOpen,
  onClose,
  title,
  description,
  closeOnBackdrop = true,
  children,
  footer,
}: DrawerProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="narauang-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 dark:bg-black/72 backdrop-blur-[3px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? 'narauang-drawer-title' : undefined}
          onClick={(event) => {
            if (closeOnBackdrop && event.target === event.currentTarget) {
              onClose();
            }
          }}
        >
          <motion.div
            key="narauang-drawer-sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={SPRING_MODAL}
            className="w-full max-w-lg rounded-t-2xl border-t-[length:var(--card-border-width)] border-x-[length:var(--card-border-width)] border-border-strong bg-surface text-primary shadow-[var(--shadow-neo-hover)] p-5 pb-8 max-h-[85dvh] flex flex-col"
          >
            <div
              className="w-10 h-1.5 rounded-full bg-border-subtle mx-auto mb-4 shrink-0"
              aria-hidden="true"
            />

            {(title || description) && (
              <div className="flex items-start justify-between gap-3 mb-4 shrink-0">
                <div className="min-w-0">
                  {title && (
                    <h2
                      id="narauang-drawer-title"
                      className="text-base font-bold text-primary leading-snug"
                    >
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p className="text-xs font-medium text-muted mt-0.5">
                      {description}
                    </p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  aria-label="Tutup panel"
                  className="-mt-1 -mr-1 shrink-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}

            <div className="overflow-y-auto flex-1">{children}</div>

            {footer && (
              <div className="mt-4 pt-3 border-t border-border-subtle shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
