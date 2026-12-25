import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Settings, Wallet } from 'lucide-react';
import { PageTransition } from '../../components/ui';
import { useAuth } from '../../features/auth/AuthContext';
import { TransactionFormModal } from '../../features/transactions/TransactionFormModal';
import { useRepository } from '../../repositories/RepositoryContext';
import { useTheme } from '../ThemeProvider';
import { BottomNav } from './BottomNav';
import { DemoBanner } from './DemoBanner';
import { TopNav } from './TopNav';

export function AppShell() {
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const repository = useRepository();
  const location = useLocation();
  const { user } = useAuth();
  const { setTheme } = useTheme();

  // Sinkronkan preferensi tema tersimpan di database/localStorage saat sesi aktif
  useEffect(() => {
    let isMounted = true;
    repository.preferences
      .get()
      .then((prefs) => {
        if (isMounted && prefs.theme) {
          setTheme(prefs.theme);
        }
      })
      .catch(() => {
        // Biarkan tema lokal saat ini apabila sinkronisasi gagal sementara
      });

    return () => {
      isMounted = false;
    };
  }, [repository, setTheme]);

  const initials = (user?.displayName ?? 'N')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-dvh bg-canvas text-primary flex flex-col overflow-x-clip">
      <DemoBanner />

      {/* Desktop Top Floating Pill Navbar (>= 768px) */}
      <TopNav onOpenQuickAdd={() => setIsQuickAddOpen(true)} />

      {/* Mobile Top Header (< 768px) */}
      <header className="md:hidden sticky top-0 z-20 bg-surface/95 border-b border-border-subtle px-3.5 h-14 flex items-center justify-between gap-2">
        <NavLink
          to="/"
          end
          aria-label="Narauang — Kembali ke Home"
          className="inline-flex items-center gap-2 min-w-0"
        >
          {({ isActive }) => (
            <>
              <span className="w-8 h-8 rounded-xl bg-accent text-on-accent border-[1.5px] border-border-strong shadow-[var(--shadow-neo)] flex items-center justify-center shrink-0">
                <Wallet className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-extrabold tracking-tight text-primary truncate">
                Narauang
              </span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-accent shrink-0"
                />
              )}
            </>
          )}
        </NavLink>

        <div className="flex items-center gap-2 shrink-0">
          <NavLink
            to="/settings"
            aria-label="Pengaturan"
            className={({ isActive }) =>
              [
                'w-9 h-9 rounded-full border-[1.5px] flex items-center justify-center transition-all',
                isActive
                  ? 'bg-accent-soft text-accent border-border-strong shadow-[var(--shadow-neo)]'
                  : 'bg-surface-elevated text-secondary border-border-subtle hover:border-border-strong hover:text-primary',
              ].join(' ')
            }
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </NavLink>

          <NavLink
            to="/profile"
            aria-label="Profil dan Pencapaian"
            className={({ isActive }) =>
              [
                'w-9 h-9 rounded-full border-[1.5px] overflow-hidden flex items-center justify-center transition-all',
                isActive
                  ? 'border-border-strong shadow-[var(--shadow-neo)] ring-2 ring-accent/40'
                  : 'border-border-strong bg-surface',
              ].join(' ')
            }
          >
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="w-full h-full bg-accent-soft text-accent flex items-center justify-center text-xs font-extrabold">
                {initials}
              </span>
            )}
          </NavLink>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 py-5 md:py-6 pb-24 md:pb-10 min-w-0">
        <PageTransition key={location.pathname}>
          <Outlet />
        </PageTransition>
      </main>

      <BottomNav onOpenQuickAdd={() => setIsQuickAddOpen(true)} />

      <TransactionFormModal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
      />
    </div>
  );
}
