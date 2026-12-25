import { motion } from 'framer-motion';
import { NavLink, useLocation } from 'react-router-dom';
import {
  ArrowLeftRight,
  CalendarDays,
  Plus,
  Settings,
  Tags,
  Wallet,
} from 'lucide-react';
import { Button, SPRING_SNAPPY } from '../../components/ui';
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
  const location = useLocation();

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
              'inline-flex items-center gap-2.5 h-12 pl-2 pr-4 rounded-full transition-all shrink-0',
              isActive
                ? 'neo-floating-nav bg-accent-soft text-primary'
                : 'bg-surface border border-border-subtle hover:border-border-strong hover:bg-surface-elevated text-primary shadow-sm',
            ].join(' ')
          }
        >
          {({ isActive }) => (
            <>
              <span className="w-8 h-8 rounded-full bg-accent text-on-accent border border-border-strong flex items-center justify-center shrink-0">
                <Wallet className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-extrabold tracking-tight leading-none">
                Narauang
              </span>
              {isActive && (
                <motion.span
                  layoutId="desktop-home-dot"
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-accent shrink-0"
                />
              )}
            </>
          )}
        </NavLink>

        {/* Tengah: Floating Pill Container 4 Menu Utama + Sliding Pill */}
        <nav
          aria-label="Navigasi utama"
          className="neo-floating-nav inline-flex items-center gap-1 p-1.5 rounded-full"
        >
          {CENTER_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={[
                  'relative inline-flex items-center gap-2 h-9 px-3 lg:px-4 rounded-full text-xs lg:text-sm transition-colors whitespace-nowrap',
                  isActive
                    ? 'text-accent font-semibold'
                    : 'text-secondary hover:text-primary font-medium',
                ].join(' ')}
              >
                {isActive && (
                  <motion.span
                    layoutId="desktop-topnav-pill"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-accent-soft border border-border-strong"
                  />
                )}
                <Icon
                  className="relative z-10 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span className="relative z-10">{item.label}</span>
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
                'w-11 h-11 rounded-full border-[length:var(--card-border-width)] flex items-center justify-center transition-all shrink-0',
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
                'w-11 h-11 rounded-full border-[length:var(--card-border-width)] overflow-hidden flex items-center justify-center transition-all shrink-0',
                isActive
                  ? 'border-accent shadow-[var(--shadow-neo)] ring-2 ring-accent/35'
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
