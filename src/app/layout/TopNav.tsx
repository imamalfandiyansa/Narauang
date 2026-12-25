import { NavLink } from 'react-router-dom';
import {
  ArrowLeftRight,
  CalendarDays,
  Plus,
  Settings,
  Tags,
  Wallet,
} from 'lucide-react';
import { Button } from '../../components/ui';
import { useAuth } from '../../features/auth/AuthContext';

export interface TopNavProps {
  onOpenQuickAdd: () => void;
}

const CENTER_NAV_ITEMS = [
  { to: '/wallets', label: 'Dompet', icon: Wallet },
  { to: '/transactions', label: 'Transaksi', icon: ArrowLeftRight },
  { to: '/calendar', label: 'Kalender', icon: CalendarDays },
  { to: '/categories', label: 'Kategori', icon: Tags },
] as const;

export function TopNav({ onOpenQuickAdd }: TopNavProps) {
  const { user } = useAuth();

  const initials = (user?.displayName ?? 'N')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="hidden md:block sticky top-0 z-30 pt-3.5 pb-1 px-4 sm:px-6 pointer-events-none">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 pointer-events-auto">
        {/* Kiri: Pill Logo + Nama Narauang (klik ke Home '/') */}
        <NavLink
          to="/"
          end
          aria-label="Narauang — Kembali ke Home"
          className={({ isActive }) =>
            [
              'inline-flex items-center gap-2.5 h-12 pl-2 pr-4 rounded-full border-[1.5px] transition-all shrink-0',
              isActive
                ? 'bg-accent-soft border-border-strong shadow-[var(--shadow-neo)] text-primary'
                : 'bg-surface border-border-subtle hover:border-border-strong hover:bg-surface-elevated text-primary',
            ].join(' ')
          }
        >
          {({ isActive }) => (
            <>
              <span className="w-8 h-8 rounded-full bg-accent text-on-accent border-[1.5px] border-border-strong flex items-center justify-center shrink-0">
                <Wallet className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-extrabold tracking-tight leading-none">
                Narauang
              </span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-accent shrink-0"
                />
              )}
            </>
          )}
        </NavLink>

        {/* Tengah: Floating Pill Container 4 Menu Utama */}
        <nav
          aria-label="Navigasi utama"
          className="inline-flex items-center gap-1 p-1.5 rounded-full bg-surface border-[1.5px] border-border-strong shadow-[var(--shadow-neo)]"
        >
          {CENTER_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  [
                    'inline-flex items-center gap-2 h-9 px-3 lg:px-4 rounded-full text-xs lg:text-sm transition-all whitespace-nowrap',
                    isActive
                      ? 'bg-accent-soft text-accent border-[1.5px] border-border-strong font-semibold'
                      : 'text-secondary hover:text-primary hover:bg-surface-elevated border-[1.5px] border-transparent font-medium',
                  ].join(' ')
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Kanan: + Catat Transaksi, Pengaturan, Avatar Profil */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="primary"
            size="md"
            rounded="full"
            className="h-11 px-3.5 lg:px-4"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={onOpenQuickAdd}
          >
            <span className="hidden lg:inline">Catat Transaksi</span>
            <span className="lg:hidden">Catat</span>
          </Button>

          <NavLink
            to="/settings"
            aria-label="Pengaturan"
            title="Pengaturan"
            className={({ isActive }) =>
              [
                'w-11 h-11 rounded-full border-[1.5px] flex items-center justify-center transition-all shrink-0',
                isActive
                  ? 'bg-accent-soft text-accent border-border-strong shadow-[var(--shadow-neo)]'
                  : 'bg-surface text-secondary border-border-subtle hover:border-border-strong hover:text-primary hover:bg-surface-elevated',
              ].join(' ')
            }
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </NavLink>

          <NavLink
            to="/profile"
            aria-label="Profil dan Pencapaian"
            title={`Profil — ${user?.displayName ?? 'Pengguna'}`}
            className={({ isActive }) =>
              [
                'w-11 h-11 rounded-full border-[1.5px] overflow-hidden flex items-center justify-center transition-all shrink-0',
                isActive
                  ? 'border-border-strong shadow-[var(--shadow-neo)] ring-2 ring-accent/40'
                  : 'border-border-strong bg-surface hover:shadow-[var(--shadow-neo)]',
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
      </div>
    </header>
  );
}
