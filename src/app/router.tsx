import type { ReactNode } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';
import { LogOut, Monitor, Moon, Sun } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui';
import { AnalyticsPage } from '../features/analytics/AnalyticsPage';
import { useAuth } from '../features/auth/AuthContext';
import { LoginPage } from '../features/auth/LoginPage';
import { CalendarPage } from '../features/calendar/CalendarPage';
import { CategoriesPage } from '../features/categories/CategoriesPage';
import { GamificationPage } from '../features/gamification/GamificationPage';
import { HomePage } from '../features/home/HomePage';
import { TransactionsPage } from '../features/transactions/TransactionsPage';
import { WalletsPage } from '../features/wallets/WalletsPage';
import type { ThemeMode } from '../types';
import { AppShell } from './layout/AppShell';
import { useTheme } from './ThemeProvider';

function AuthLoadingScreen() {
  return (
    <div className="min-h-dvh bg-canvas flex items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-4">
        <div className="h-12 w-12 rounded-2xl bg-surface-elevated animate-pulse mx-auto" />
        <div className="h-4 w-36 rounded-xl bg-surface-elevated animate-pulse mx-auto" />
        <div className="h-28 rounded-2xl bg-surface-elevated animate-pulse" />
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function SettingsPlaceholderPage() {
  const { user, mode, signOut } = useAuth();
  const { theme, setTheme } = useTheme();

  const themeChoices: { value: ThemeMode; label: string; icon: typeof Sun }[] =
    [
      { value: 'light', label: 'Light (Warm Sage)', icon: Sun },
      { value: 'dark', label: 'Dark (Deep Forest)', icon: Moon },
      { value: 'system', label: 'Ikuti Sistem', icon: Monitor },
    ];

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
            Pengaturan
          </h1>
          <p className="text-xs sm:text-sm text-secondary mt-0.5">
            Atur tema tampilan dan sesi akun Anda.
          </p>
        </div>
        <Badge variant="neutral">Target Lengkap: Fase 5</Badge>
      </div>

      <Card variant="default">
        <CardHeader>
          <div>
            <CardTitle>Tema Tampilan</CardTitle>
            <CardDescription className="mt-0.5">
              Perubahan langsung diterapkan ke seluruh antarmuka.
            </CardDescription>
          </div>
        </CardHeader>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {themeChoices.map((choice) => {
            const Icon = choice.icon;
            const active = theme === choice.value;
            return (
              <button
                key={choice.value}
                type="button"
                onClick={() => setTheme(choice.value)}
                className={[
                  'flex items-center justify-center gap-2 h-11 px-3 rounded-xl text-sm font-semibold transition-all cursor-pointer',
                  active
                    ? 'bg-accent-soft text-accent border-[1.5px] border-border-strong shadow-[var(--shadow-neo)]'
                    : 'bg-surface-elevated text-secondary border border-border-subtle hover:text-primary',
                ].join(' ')}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{choice.label}</span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card variant="subtle">
        <CardHeader>
          <div>
            <CardTitle>Akun &amp; Sesi</CardTitle>
            <CardDescription className="mt-0.5">
              {user?.displayName} · {user?.email}
            </CardDescription>
          </div>
          <Badge variant={mode === 'demo' ? 'streak' : 'accent'}>
            {mode === 'demo' ? 'Mode Demo' : 'Google OAuth'}
          </Badge>
        </CardHeader>

        <p className="text-xs text-muted mb-4 leading-relaxed">
          Pengaturan kurs manual USD→IDR dan tombol Reset Data Demo akan
          dilengkapi pada Fase 5.
        </p>

        <Button
          variant="danger"
          size="md"
          leftIcon={<LogOut className="h-4 w-4" />}
          onClick={() => void signOut()}
        >
          Keluar dari Akun
        </Button>
      </Card>
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />

        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<HomePage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/wallets" element={<WalletsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/achievements" element={<GamificationPage />} />
          <Route path="/settings" element={<SettingsPlaceholderPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
