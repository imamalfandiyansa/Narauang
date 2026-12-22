import { LogIn, LogOut, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';

export function DemoBanner() {
  const { mode, signInWithGoogle, signOut, isSupabaseConfigured } = useAuth();
  const navigate = useNavigate();

  if (mode !== 'demo') return null;

  const handleSwitchToGoogle = async () => {
    if (isSupabaseConfigured) {
      await signInWithGoogle();
    } else {
      await signOut();
      navigate('/login');
    }
  };

  const handleExitDemo = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div
      role="status"
      className="bg-streak-soft border-b border-border-subtle text-primary text-xs py-2 px-4 flex flex-wrap items-center justify-between gap-2"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Sparkles className="h-3.5 w-3.5 text-streak shrink-0" aria-hidden="true" />
        <p className="font-medium truncate">
          <span className="font-bold">Mode Demo Aktif</span>
          <span className="text-secondary hidden sm:inline">
            {' '}
            — Data tersimpan lokal di browser
          </span>
        </p>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={handleSwitchToGoogle}
          className="inline-flex items-center gap-1 font-semibold text-accent hover:underline cursor-pointer"
        >
          <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Masuk Google</span>
        </button>

        <span className="text-border-subtle" aria-hidden="true">
          |
        </span>

        <button
          type="button"
          onClick={handleExitDemo}
          className="inline-flex items-center gap-1 font-semibold text-secondary hover:text-primary hover:underline cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );
}
