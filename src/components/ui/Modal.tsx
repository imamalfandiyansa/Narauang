import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Button } from './Button';
import { SPRING_MODAL } from './MotionPrimitives';

export type ModalSize = 'sm' | 'md' | 'lg';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  size?: ModalSize;
  closeOnBackdrop?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
};

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  size = 'md',
  closeOnBackdrop = true,
  children,
  footer,
}: ModalProps) {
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
          key="narauang-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-overlay backdrop-blur-[3px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? 'narauang-modal-title' : undefined}
          onClick={(event) => {
            if (closeOnBackdrop && event.target === event.currentTarget) {
              onClose();
            }
          }}
        >
          <motion.div
            key="narauang-modal-dialog"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={SPRING_MODAL}
            className={[
              'bg-surface text-primary border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo-hover)]',
              'rounded-2xl w-full p-5 max-h-[90dvh] flex flex-col',
              SIZE_CLASSES[size],
            ].join(' ')}
          >
            {(title || description) && (
              <div className="flex items-start justify-between gap-3 mb-4 shrink-0">
                <div className="min-w-0">
                  {title && (
                    <h2
                      id="narauang-modal-title"
                      className="text-base font-bold text-primary leading-snug"
                    >
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p className="text-xs font-medium text-muted mt-1">
                      {description}
                    </p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  aria-label="Tutup modal"
                  className="-mt-1 -mr-1 shrink-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}

            <div className="overflow-y-auto flex-1 overscroll-contain -mx-1 px-1">
              {children}
            </div>

            {footer && (
              <div className="mt-5 pt-3 border-t border-border-subtle flex items-center justify-end gap-2 shrink-0">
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
