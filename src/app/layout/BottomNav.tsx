import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  CalendarDays,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  Moon,
  PieChart,
  Plus,
  Settings,
  Sun,
  Tags,
  Trophy,
  Wallet,
} from 'lucide-react';
import { Badge, Button, Drawer } from '../../components/ui';
import { useAuth } from '../../features/auth/AuthContext';
import { useRepository } from '../../repositories/RepositoryContext';
import type { ThemeMode } from '../../types';
import { useTheme } from '../ThemeProvider';

export interface BottomNavProps {
  onOpenQuickAdd: () => void;
}

const DRAWER_MENU_ITEMS = [
  {
    to: '/wallets',
    label: 'Dompet',
    description: 'Saldo IDR & USD serta transfer',
    icon: Wallet,
  },
  {
    to: '/categories',
    label: 'Kategori',
    description: 'Kategori induk, sub-kategori & rincian',
    icon: Tags,
  },
  {
    to: '/calendar',
    label: 'Kalender',
    description: 'Arus kas 1 bulan penuh',
    icon: CalendarDays,
  },
  {
    to: '/achievements',
    label: 'Pencapaian',
    description: 'Streak, XP, level & galeri badge',
    icon: Trophy,
  },
  {
    to: '/settings',
    label: 'Pengaturan',
    description: 'Tema, kurs USD→IDR & akun',
    icon: Settings,
  },
] as const;

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Terang', icon: Sun },
  { value: 'dark', label: 'Gelap', icon: Moon },
  { value: 'system', label: 'Sistem', icon: Monitor },
];

export function BottomNav({ onOpenQuickAdd }: BottomNavProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, mode, signOut } = useAuth();
  const repository = useRepository();
  const { theme, setTheme } = useTheme();

  const handleChangeTheme = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    void repository.preferences.update({ theme: nextTheme }).catch(() => {});
  };

  const isDrawerRouteActive = DRAWER_MENU_ITEMS.some((item) =>
    location.pathname.startsWith(item.to),
  );

  const handleNavigate = (to: string) => {
    setIsMenuOpen(false);
    navigate(to);
  };

  const handleSignOut = async () => {
    setIsMenuOpen(false);
    await signOut();
    navigate('/login');
  };

  return (
    <>
      <nav
        aria-label="Navigasi mobile"
        className="md:hidden fixed bottom-0 inset-x-0 h-16 bg-surface border-t-[1.5px] border-border-strong px-2 z-30 grid grid-cols-5 items-center"
      >
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            [
              'flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl text-[11px] font-semibold transition-colors',
              isActive ? 'text-accent' : 'text-muted hover:text-primary',
            ].join(' ')
          }
        >
          <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
          <span>Home</span>
        </NavLink>

        <NavLink
          to="/transactions"
          className={({ isActive }) =>
            [
              'flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl text-[11px] font-semibold transition-colors',
              isActive ? 'text-accent' : 'text-muted hover:text-primary',
            ].join(' ')
          }
        >
          <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
          <span>Transaksi</span>
        </NavLink>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onOpenQuickAdd}
            aria-label="Catat Transaksi"
            className="w-12 h-12 -mt-5 rounded-full bg-accent hover:bg-accent-hover text-on-accent neo-interactive flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Plus className="h-6 w-6 stroke-[2.5]" aria-hidden="true" />
          </button>
        </div>

        <NavLink
          to="/analytics"
          className={({ isActive }) =>
            [
              'flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl text-[11px] font-semibold transition-colors',
              isActive ? 'text-accent' : 'text-muted hover:text-primary',
            ].join(' ')
          }
        >
          <PieChart className="h-5 w-5" aria-hidden="true" />
          <span>Analitik</span>
        </NavLink>

        <button
          type="button"
          onClick={() => setIsMenuOpen(true)}
          aria-expanded={isMenuOpen}
          aria-haspopup="dialog"
          className={[
            'flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer',
            isMenuOpen || isDrawerRouteActive
              ? 'text-accent'
              : 'text-muted hover:text-primary',
          ].join(' ')}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
          <span>Menu</span>
        </button>
      </nav>

      <Drawer
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        title="Menu Narauang"
        description={
          user
            ? `${user.displayName} (${mode === 'demo' ? 'Mode Demo' : user.email})`
            : undefined
        }
        footer={
          <Button
            variant="danger"
            size="md"
            fullWidth
            leftIcon={<LogOut className="h-4 w-4" />}
            onClick={() => void handleSignOut()}
          >
            Keluar dari Akun
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            {DRAWER_MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname.startsWith(item.to);
              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => handleNavigate(item.to)}
                  className={[
                    'w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all cursor-pointer',
                    isActive
                      ? 'bg-accent-soft text-accent border-[1.5px] border-border-strong shadow-[var(--shadow-neo)]'
                      : 'bg-surface-elevated/70 hover:bg-surface-elevated text-primary border border-border-subtle',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
                      isActive
                        ? 'bg-accent text-on-accent'
                        : 'bg-surface border border-border-subtle text-secondary',
                    ].join(' ')}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold leading-tight">
                      {item.label}
                    </span>
                    <span className="block text-xs text-muted truncate mt-0.5">
                      {item.description}
                    </span>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 text-muted shrink-0"
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-border-subtle">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Tema Tampilan
              </span>
              <Badge variant={mode === 'demo' ? 'streak' : 'accent'}>
                {mode === 'demo' ? 'Mode Demo' : 'Cloud Sync'}
              </Badge>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const selected = theme === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleChangeTheme(opt.value)}
                    className={[
                      'flex items-center justify-center gap-1.5 h-9 rounded-xl text-xs font-semibold transition-all cursor-pointer',
                      selected
                        ? 'bg-accent-soft text-accent border-[1.5px] border-border-strong shadow-[var(--shadow-neo)]'
                        : 'bg-surface-elevated text-secondary border border-border-subtle hover:text-primary',
                    ].join(' ')}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Drawer>
    </>
  );
}
