import { useState } from 'react';
import { Moon, Sparkles, Sun, Wallet } from 'lucide-react';
import { useTheme } from '../../app/ThemeProvider';
import { Badge, Button, Card } from '../../components/ui';
import { useAuth } from './AuthContext';

function GoogleLogo() {
  return (
    <svg
      className="h-5 w-5 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function LoginPage() {
  const { signInWithGoogle, enterDemoMode, authError, isSupabaseConfigured } =
    useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    try {
      await signInWithGoogle();
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-canvas text-primary flex flex-col relative px-4 py-8">
      <div className="flex justify-end max-w-5xl w-full mx-auto">
        <Button
          variant="secondary"
          size="sm"
          onClick={toggleTheme}
          leftIcon={
            resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )
          }
          aria-label="Ubah tema tampilan"
        >
          {resolvedTheme === 'dark' ? 'Light' : 'Dark'}
        </Button>
      </div>

      <main className="flex-1 flex items-center justify-center py-6">
        <div className="w-full max-w-sm">
          <Card variant="default" padding="md" className="sm:p-6">
            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-2xl bg-accent text-on-accent border-[1.5px] border-border-strong shadow-[var(--shadow-neo)] flex items-center justify-center mx-auto mb-4">
                <Wallet className="h-7 w-7" aria-hidden="true" />
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight text-primary">
                Narauang
              </h1>
              <p className="text-sm text-secondary mt-1.5 leading-relaxed">
                Catat keuangan harian tanpa ribet, dukung IDR &amp; USD.
              </p>

              <div className="flex items-center justify-center gap-1.5 mt-3">
                <Badge variant="neutral" mono>
                  IDR
                </Badge>
                <Badge variant="neutral" mono>
                  USD
                </Badge>
                <Badge variant="accent">Dual-Currency</Badge>
              </div>
            </div>

            {authError && (
              <div
                role="alert"
                className="mb-4 rounded-xl bg-expense-soft border border-expense/40 px-3.5 py-2.5 text-xs font-medium text-expense leading-relaxed"
              >
                {authError}
              </div>
            )}

            <div className="space-y-3">
              <Button
                variant="secondary"
                size="lg"
                rounded="full"
                fullWidth
                isLoading={isGoogleLoading}
                leftIcon={<GoogleLogo />}
                onClick={handleGoogleLogin}
              >
                Masuk dengan Google
              </Button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-border-subtle" />
                <span className="shrink-0 mx-3 text-xs font-medium text-muted">
                  atau
                </span>
                <div className="flex-grow border-t border-border-subtle" />
              </div>

              <Button
                variant="primary"
                size="lg"
                rounded="full"
                fullWidth
                leftIcon={<Sparkles className="h-4 w-4" />}
                onClick={enterDemoMode}
              >
                Coba Mode Demo
              </Button>

              <p className="text-xs text-muted text-center leading-relaxed pt-1">
                Data contoh tersimpan lokal di browser, bisa direset kapan saja.
              </p>
            </div>

            {!isSupabaseConfigured && (
              <div className="mt-5 pt-3.5 border-t border-border-subtle text-[11px] text-muted text-center">
                Env Supabase belum diisi — gunakan{' '}
                <span className="font-semibold text-primary">
                  Coba Mode Demo
                </span>{' '}
                untuk langsung menjelajah.
              </div>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}
