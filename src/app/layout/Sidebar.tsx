import { Link, NavLink } from 'react-router-dom';
import {
  ArrowLeftRight,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Moon,
  PieChart,
  Plus,
  Settings,
  Sun,
  Tags,
  User,
  Wallet,
} from 'lucide-react';
import { Badge, Button } from '../../components/ui';
import { useAuth } from '../../features/auth/AuthContext';
import { useRepository } from '../../repositories/RepositoryContext';
import { useTheme } from '../ThemeProvider';

export interface SidebarProps {
  onOpenQuickAdd: () => void;
}

const DESKTOP_NAV_ITEMS = [
  { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/transactions', label: 'Transaksi', icon: ArrowLeftRight },
  { to: '/calendar', label: 'Kalender', icon: CalendarDays },
  { to: '/analytics', label: 'Analitik', icon: PieChart },
  { to: '/wallets', label: 'Dompet', icon: Wallet },
  { to: '/categories', label: 'Kategori', icon: Tags },
  { to: '/profile', label: 'Profil', icon: User },
  { to: '/settings', label: 'Pengaturan', icon: Settings },
] as const;

export function Sidebar({ onOpenQuickAdd }: SidebarProps) {
  const { user, mode, signOut } = useAuth();
  const repository = useRepository();
  const { resolvedTheme, setTheme } = useTheme();

  const handleToggleTheme = () => {
    const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    void repository.preferences.update({ theme: nextTheme }).catch(() => {});
  };

  const initials = (user?.displayName ?? 'N')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 md:left-0 bg-surface border-r border-border-subtle z-30">
      <div className="p-4 border-b border-border-subtle">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-accent text-on-accent border-[1.5px] border-border-strong shadow-[var(--shadow-neo)] flex items-center justify-center shrink-0">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="block text-base font-extrabold tracking-tight text-primary leading-tight">
                Narauang
              </span>
              <span className="block text-[11px] font-medium text-muted leading-tight">
                Personal Finance
              </span>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={handleToggleTheme}
            aria-label="Ubah tema tampilan"
            title={
              resolvedTheme === 'dark'
                ? 'Beralih ke Light Mode'
                : 'Beralih ke Dark Mode'
            }
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>
        </div>

        <Button
          variant="primary"
          size="md"
          fullWidth
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={onOpenQuickAdd}
        >
          Catat Transaksi
        </Button>
      </div>

      <nav
        aria-label="Navigasi utama"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
      >
        {DESKTOP_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={'end' in item ? item.end : false}
              className={({ isActive }) =>
                [
                  'flex items-center gap-3 px-3 py-2.5 text-sm rounded-xl transition-all',
                  isActive
                    ? 'bg-accent-soft text-accent font-semibold border-[1.5px] border-border-strong shadow-[var(--shadow-neo)]'
                    : 'text-secondary hover:bg-surface-elevated hover:text-primary font-medium border-[1.5px] border-transparent',
                ].join(' ')
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border-subtle">
        <div className="flex items-center gap-2 p-2 rounded-xl bg-surface-elevated border border-border-subtle">
          <Link
            to="/profile"
            className="flex items-center gap-2.5 min-w-0 flex-1 rounded-lg hover:opacity-85 transition-opacity"
            title="Buka halaman Profil"
          >
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.displayName}
                className="w-8 h-8 rounded-lg object-cover border border-border-subtle shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent border border-accent/30 flex items-center justify-center text-xs font-bold shrink-0">
                {initials}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-primary truncate">
                {user?.displayName ?? 'Pengguna'}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Badge
                  variant={mode === 'demo' ? 'streak' : 'accent'}
                  className="px-1.5 py-0 text-[10px]"
                >
                  {mode === 'demo' ? 'Demo' : 'Google'}
                </Badge>
              </div>
            </div>
          </Link>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => void signOut()}
            aria-label="Keluar dari akun"
            title="Keluar"
            className="h-8 w-8 shrink-0"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </aside>
  );
}
