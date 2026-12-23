import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Moon, Sun, Wallet } from 'lucide-react';
import { Button } from '../../components/ui';
import { TransactionFormModal } from '../../features/transactions/TransactionFormModal';
import { useRepository } from '../../repositories/RepositoryContext';
import { useTheme } from '../ThemeProvider';
import { BottomNav } from './BottomNav';
import { DemoBanner } from './DemoBanner';
import { Sidebar } from './Sidebar';

export function AppShell() {
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const repository = useRepository();
  const { resolvedTheme, setTheme } = useTheme();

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

  const handleQuickToggleTheme = () => {
    const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    void repository.preferences.update({ theme: nextTheme }).catch(() => {});
  };

  return (
    <div className="min-h-dvh bg-canvas text-primary flex overflow-x-clip">
      <Sidebar onOpenQuickAdd={() => setIsQuickAddOpen(true)} />

      <div className="flex-1 flex flex-col min-w-0 md:pl-64">
        <DemoBanner />

        <header className="md:hidden sticky top-0 z-20 bg-surface/95 border-b border-border-subtle px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-accent text-on-accent border-[1.5px] border-border-strong shadow-[var(--shadow-neo)] flex items-center justify-center shrink-0">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-base font-extrabold tracking-tight text-primary truncate">
              Narauang
            </span>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={handleQuickToggleTheme}
            aria-label="Ubah tema tampilan"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 py-5 pb-24 md:pb-8 min-w-0">
          <Outlet />
        </main>
      </div>

      <BottomNav onOpenQuickAdd={() => setIsQuickAddOpen(true)} />

      <TransactionFormModal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
      />
    </div>
  );
}
