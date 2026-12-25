import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import type { AuthContextValue, AuthMode, AuthUser } from '../../types';

const DEMO_AUTH_STORAGE_KEY = 'narauang_auth_mode_v1';
const DEMO_NICKNAME_STORAGE_KEY = 'narauang_demo_nickname_v1';
const DEFAULT_DEMO_NICKNAME = 'Pengguna Demo';

export interface ExtendedAuthContextValue extends AuthContextValue {
  authError: string | null;
  clearAuthError: () => void;
  isSupabaseConfigured: boolean;
  updateDisplayName: (nextNickname: string) => Promise<void>;
}

const AuthContext = createContext<ExtendedAuthContextValue | undefined>(
  undefined,
);

function readDemoNickname(): string {
  if (typeof window === 'undefined') return DEFAULT_DEMO_NICKNAME;
  try {
    const saved = window.localStorage.getItem(DEMO_NICKNAME_STORAGE_KEY);
    if (saved && saved.trim()) {
      return saved.trim();
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_DEMO_NICKNAME;
}

function writeDemoNickname(nickname: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_NICKNAME_STORAGE_KEY, nickname);
  } catch {
    // Ignore storage write errors
  }
}

function buildDemoUser(): AuthUser {
  return {
    id: 'demo-user-local',
    email: 'demo@narauang.app',
    displayName: readDemoNickname(),
    avatarUrl: null,
    mode: 'demo',
  };
}

function mapSupabaseUser(sbUser: SupabaseUser): AuthUser {
  const metadata = sbUser.user_metadata ?? {};
  const displayName =
    (typeof metadata.display_name === 'string' &&
      metadata.display_name.trim()) ||
    (typeof metadata.full_name === 'string' && metadata.full_name.trim()) ||
    (typeof metadata.name === 'string' && metadata.name.trim()) ||
    sbUser.email?.split('@')[0] ||
    'Pengguna Narauang';

  const avatarUrl =
    (typeof metadata.avatar_url === 'string' && metadata.avatar_url) ||
    (typeof metadata.picture === 'string' && metadata.picture) ||
    null;

  return {
    id: sbUser.id,
    email: sbUser.email ?? '',
    displayName,
    avatarUrl,
    mode: 'supabase',
  };
}

function readDemoFlag(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DEMO_AUTH_STORAGE_KEY) === 'demo';
  } catch {
    return false;
  }
}

function writeDemoFlag(enabled: boolean) {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) {
      window.localStorage.setItem(DEMO_AUTH_STORAGE_KEY, 'demo');
    } else {
      window.localStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [mode, setMode] = useState<AuthMode | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function bootstrapAuth() {
      if (!supabase) {
        if (readDemoFlag()) {
          if (isMounted) {
            setUser(buildDemoUser());
            setMode('demo');
          }
        }
        if (isMounted) {
          setIsLoading(false);
        }
        return;
      }

      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (!isMounted) return;

        if (error) {
          setAuthError(error.message);
        }

        if (session?.user) {
          writeDemoFlag(false);
          setUser(mapSupabaseUser(session.user));
          setMode('supabase');
        } else if (readDemoFlag()) {
          setUser(buildDemoUser());
          setMode('demo');
        } else {
          setUser(null);
          setMode(null);
        }
      } catch {
        if (!isMounted) return;
        if (readDemoFlag()) {
          setUser(buildDemoUser());
          setMode('demo');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void bootstrapAuth();

    if (!supabase) {
      return () => {
        isMounted = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;

      if (session?.user) {
        writeDemoFlag(false);
        setAuthError(null);
        setUser(mapSupabaseUser(session.user));
        setMode('supabase');
        setIsLoading(false);
      } else if (!readDemoFlag()) {
        setUser(null);
        setMode(null);
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);

    if (!supabase) {
      setAuthError(
        'Konfigurasi Supabase belum diatur (.env.local). Gunakan Mode Demo 1-klik untuk langsung mencoba aplikasi.',
      );
      return;
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/`,
      },
    });

    if (error) {
      setAuthError(error.message);
    }
  }, []);

  const enterDemoMode = useCallback(() => {
    setAuthError(null);
    writeDemoFlag(true);
    setUser(buildDemoUser());
    setMode('demo');
    setIsLoading(false);
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    writeDemoFlag(false);

    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setAuthError(error.message);
      }
    }

    setUser(null);
    setMode(null);
  }, [mode]);

  const updateDisplayName = useCallback(
    async (nextNickname: string) => {
      const trimmed = nextNickname.trim();
      if (!trimmed) {
        throw new Error('Nickname tidak boleh kosong.');
      }
      if (trimmed.length > 40) {
        throw new Error('Nickname maksimal 40 karakter.');
      }

      if (mode === 'demo') {
        writeDemoNickname(trimmed);
        setUser((prev) => (prev ? { ...prev, displayName: trimmed } : prev));
        return;
      }

      if (mode === 'supabase' && supabase) {
        const { data, error } = await supabase.auth.updateUser({
          data: { display_name: trimmed },
        });
        if (error) {
          throw new Error(error.message);
        }
        if (data.user) {
          setUser(mapSupabaseUser(data.user));
        } else {
          setUser((prev) => (prev ? { ...prev, displayName: trimmed } : prev));
        }
        return;
      }

      throw new Error('Sesi autentikasi tidak ditemukan.');
    },
    [mode],
  );

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const value = useMemo<ExtendedAuthContextValue>(
    () => ({
      user,
      mode,
      isLoading,
      isAuthenticated: Boolean(user && mode),
      signInWithGoogle,
      enterDemoMode,
      signOut,
      authError,
      clearAuthError,
      isSupabaseConfigured,
      updateDisplayName,
    }),
    [
      user,
      mode,
      isLoading,
      signInWithGoogle,
      enterDemoMode,
      signOut,
      authError,
      clearAuthError,
      updateDisplayName,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): ExtendedAuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth harus dipanggil di dalam AuthProvider');
  }
  return context;
}
