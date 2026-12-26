import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CreditCard,
  Moon,
  Plus,
  SlidersHorizontal,
  Sun,
  Wallet,
} from 'lucide-react';
import {
  Badge,
  Button,
  EASE_OUT_FAST,
  SPRING_MODAL,
  SPRING_SNAPPY,
} from '../../components/ui';

export interface OnboardingTourModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete?: () => void;
}

interface TourStep {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    eyebrow: 'Langkah 1 dari 4',
    title: 'Selamat datang di Narauang',
    description:
      'Kelola dompet Rupiah (IDR) dan US Dollar (USD) dalam satu tempat dengan rapi — saldo tidak pernah tercampur, dan estimasi kurs selalu siap kapan pun dibutuhkan.',
  },
  {
    id: 'quick-add',
    eyebrow: 'Langkah 2 dari 4',
    title: 'Catat Transaksi Cepat',
    description:
      'Ketuk tombol + hijau besar di tengah bawah (atau kanan atas di layar lebar) untuk mencatat pemasukan, pengeluaran, maupun transfer antar mata uang dalam hitungan detik.',
  },
  {
    id: 'wallets-calendar',
    eyebrow: 'Langkah 3 dari 4',
    title: 'Dompet & Kalender Arus Kas',
    description:
      'Pisahkan pos danamu lewat kartu dompet penuh warna (Cash, Bank, E-Wallet, Investasi USD) lalu pantau keluar-masuk uang harian langsung dari Kalender Arus Kas.',
  },
  {
    id: 'customize',
    eyebrow: 'Langkah 4 dari 4',
    title: 'Sesuaikan Tampilanmu',
    description:
      'Beranda sengaja dibuat ringkas dulu. Nyalakan grafik analitik & streak kapan saja lewat tombol "Atur Home", dan ganti tema Terang/Gelap dari Menu atau Pengaturan.',
  },
];

const SLIDE_VARIANTS = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 44 : -44,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -44 : 44,
    opacity: 0,
  }),
};

function StepIllustration({ stepIndex }: { stepIndex: number }) {
  if (stepIndex === 0) {
    return (
      <div className="w-full rounded-2xl surface-hero text-on-hero p-5 border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-hero)] flex flex-col items-center justify-center gap-3 min-h-[144px]">
        <div className="w-12 h-12 rounded-2xl bg-surface/15 border border-on-hero/25 flex items-center justify-center">
          <Wallet className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-surface text-primary text-xs font-mono font-bold border border-border-strong shadow-xs">
            Rp · IDR
          </span>
          <span className="text-xs font-bold opacity-80">+</span>
          <span className="px-3 py-1 rounded-full bg-surface text-transfer text-xs font-mono font-bold border border-border-strong shadow-xs">
            $ · USD
          </span>
        </div>
      </div>
    );
  }

  if (stepIndex === 1) {
    return (
      <div className="w-full rounded-2xl bg-surface-slot border border-border-subtle p-5 flex flex-col items-center justify-center gap-3.5 min-h-[144px]">
        <motion.div
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          className="w-14 h-14 rounded-full bg-accent text-on-accent border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo-hover)] flex items-center justify-center"
        >
          <Plus className="h-7 w-7 stroke-[2.6]" aria-hidden="true" />
        </motion.div>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <Badge variant="expense">Pengeluaran</Badge>
          <Badge variant="income">Pemasukan</Badge>
          <Badge variant="transfer">Transfer Kurs</Badge>
        </div>
      </div>
    );
  }

  if (stepIndex === 2) {
    return (
      <div className="w-full rounded-2xl bg-calendar-header border border-border-subtle p-4 grid grid-cols-2 gap-2.5 min-h-[144px] items-center">
        <div className="rounded-xl bg-accent text-on-accent p-3 border border-border-strong shadow-[var(--shadow-neo)] space-y-2">
          <div className="flex items-center justify-between">
            <CreditCard className="h-4 w-4 opacity-90" aria-hidden="true" />
            <span className="text-[10px] font-mono font-bold opacity-85">
              IDR · USD
            </span>
          </div>
          <div>
            <p className="text-[10px] opacity-80">Kartu Dompet</p>
            <p className="text-xs font-bold font-numeric mt-0.5">
              Cash · Bank · USD
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-surface p-3 border border-border-subtle space-y-2">
          <div className="flex items-center gap-1.5 text-primary">
            <CalendarDays
              className="h-4 w-4 text-accent shrink-0"
              aria-hidden="true"
            />
            <span className="text-xs font-bold">Kalender</span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {[
              { d: '12', dot: 'bg-income' },
              { d: '13', dot: 'bg-expense' },
              { d: '14', dot: 'bg-streak' },
              { d: '15', dot: 'bg-income' },
            ].map((cell) => (
              <div
                key={cell.d}
                className="rounded-lg bg-surface-elevated py-1.5 flex flex-col items-center gap-1"
              >
                <span className="text-[10px] font-bold font-numeric text-primary">
                  {cell.d}
                </span>
                <span className={`w-1.5 h-1.5 rounded-full ${cell.dot}`} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full rounded-2xl surface-streak p-4 flex flex-col items-center justify-center gap-3 min-h-[144px]">
      <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface border-[length:var(--card-border-width)] border-border-strong shadow-[var(--shadow-neo)] text-xs font-bold text-primary">
        <SlidersHorizontal
          className="h-4 w-4 text-accent"
          aria-hidden="true"
        />
        <span>Atur Home</span>
        <span className="text-[11px] font-medium text-muted">
          · Grafik &amp; Streak
        </span>
      </div>

      <div className="inline-flex items-center gap-1.5 p-1 rounded-full bg-surface border border-border-subtle">
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent-soft text-accent text-[11px] font-bold">
          <Sun className="h-3.5 w-3.5" aria-hidden="true" />
          Terang
        </span>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-secondary text-[11px] font-semibold">
          <Moon className="h-3.5 w-3.5" aria-hidden="true" />
          Gelap
        </span>
      </div>
    </div>
  );
}

export function OnboardingTourModal({
  isOpen,
  onClose,
  onComplete,
}: OnboardingTourModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
      setDirection(1);
    }
  }, [isOpen]);

  const finishTour = () => {
    onComplete?.();
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        finishTour();
      } else if (event.key === 'ArrowRight') {
        if (stepIndex < TOUR_STEPS.length - 1) {
          setDirection(1);
          setStepIndex((prev) => prev + 1);
        }
      } else if (event.key === 'ArrowLeft') {
        if (stepIndex > 0) {
          setDirection(-1);
          setStepIndex((prev) => prev - 1);
        }
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  });

  const handleGoToStep = (nextIdx: number) => {
    if (nextIdx === stepIndex) return;
    setDirection(nextIdx > stepIndex ? 1 : -1);
    setStepIndex(nextIdx);
  };

  const handleNext = () => {
    if (stepIndex < TOUR_STEPS.length - 1) {
      setDirection(1);
      setStepIndex((prev) => prev + 1);
    } else {
      finishTour();
    }
  };

  const handlePrev = () => {
    if (stepIndex > 0) {
      setDirection(-1);
      setStepIndex((prev) => prev - 1);
    }
  };

  const currentStep = TOUR_STEPS[stepIndex];
  const isLastStep = stepIndex === TOUR_STEPS.length - 1;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="narauang-onboarding-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="narauang-onboarding-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              finishTour();
            }
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-overlay backdrop-blur-[3px]"
        >
          <motion.div
            key="narauang-onboarding-dialog"
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={SPRING_MODAL}
            onTouchStart={(event) => {
              touchStartX.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              if (touchStartX.current === null) return;
              const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
              const delta = endX - touchStartX.current;
              touchStartX.current = null;
              if (delta <= -45 && stepIndex < TOUR_STEPS.length - 1) {
                handleNext();
              } else if (delta >= 45 && stepIndex > 0) {
                handlePrev();
              }
            }}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border-t-[length:var(--card-border-width)] border-x-[length:var(--card-border-width)] sm:border-[length:var(--card-border-width)] border-border-strong bg-surface text-primary shadow-[var(--shadow-neo-hover)] p-5 pb-7 sm:p-6 overflow-hidden"
          >
            {/* Header Bar: Nomor Langkah + Tombol Lewati */}
            <div className="flex items-center justify-between gap-2 mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-accent font-numeric">
                {currentStep.eyebrow}
              </span>
              <button
                type="button"
                onClick={finishTour}
                className="text-xs font-semibold text-muted hover:text-primary px-2 py-1 rounded-lg hover:bg-surface-elevated transition-colors cursor-pointer"
              >
                Lewati
              </button>
            </div>

            {/* Konten Step Beranimasi Slide */}
            <div className="overflow-hidden min-h-[268px] flex flex-col justify-between">
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={currentStep.id}
                  custom={direction}
                  variants={SLIDE_VARIANTS}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.22, ease: EASE_OUT_FAST }}
                  className="space-y-4"
                >
                  <StepIllustration stepIndex={stepIndex} />

                  <div className="space-y-1.5 text-center sm:text-left">
                    <h2
                      id="narauang-onboarding-title"
                      className="text-lg font-extrabold tracking-tight text-primary"
                    >
                      {currentStep.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-secondary leading-relaxed">
                      {currentStep.description}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Indikator Titik Progress */}
            <div
              className="flex items-center justify-center gap-2 my-5"
              role="tablist"
              aria-label="Langkah panduan"
            >
              {TOUR_STEPS.map((step, idx) => {
                const active = idx === stepIndex;
                return (
                  <button
                    key={step.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Buka langkah ${idx + 1}: ${step.title}`}
                    onClick={() => handleGoToStep(idx)}
                    className="p-1 cursor-pointer"
                  >
                    <motion.span
                      layout
                      transition={SPRING_SNAPPY}
                      className={[
                        'block h-2 rounded-full transition-colors',
                        active
                          ? 'w-7 bg-accent'
                          : idx < stepIndex
                            ? 'w-2 bg-accent/45'
                            : 'w-2 bg-border-subtle',
                      ].join(' ')}
                    />
                  </button>
                );
              })}
            </div>

            {/* Tombol Navigasi Bawah */}
            <div className="flex items-center justify-between gap-2.5">
              {stepIndex > 0 ? (
                <Button
                  variant="secondary"
                  size="md"
                  rounded="full"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={handlePrev}
                >
                  Kembali
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="md"
                  rounded="full"
                  onClick={finishTour}
                >
                  Nanti Saja
                </Button>
              )}

              <Button
                variant="primary"
                size="md"
                rounded="full"
                rightIcon={
                  isLastStep ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <ArrowRight className="h-4 w-4" />
                  )
                }
                onClick={handleNext}
              >
                {isLastStep ? 'Mulai Pakai' : 'Lanjut'}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
