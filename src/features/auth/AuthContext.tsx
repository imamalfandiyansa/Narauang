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
import { clearPageCache } from '../../lib/pageCache';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import type { AuthContextValue, AuthMode, AuthUser } from '../../types';

const DEMO_AUTH_STORAGE_KEY = 'narauang_auth_mode_v1';
const DEMO_NICKNAME_STORAGE_KEY = 'narauang_demo_nickname_v1';
const DEMO_AVATAR_STORAGE_KEY = 'narauang_demo_avatar_v1';
const DEFAULT_DEMO_NICKNAME = 'Pengguna Demo';

export interface ExtendedAuthContextValue extends AuthContextValue {
  authError: string | null;
  clearAuthError: () => void;
  isSupabaseConfigured: boolean;
  googleAvatarUrl: string | null;
  hasCustomAvatar: boolean;
  updateDisplayName: (nextNickname: string) => Promise<void>;
  updateAvatar: (nextAvatarUrl: string | null) => Promise<void>;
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

function readDemoAvatar(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(DEMO_AVATAR_STORAGE_KEY);
    if (saved && saved.trim()) {
      return saved.trim();
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function writeDemoAvatar(avatarUrl: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (avatarUrl && avatarUrl.trim()) {
      window.localStorage.setItem(DEMO_AVATAR_STORAGE_KEY, avatarUrl.trim());
    } else {
      window.localStorage.removeItem(DEMO_AVATAR_STORAGE_KEY);
    }
  } catch {
    // Ignore storage write errors
  }
}

interface MappedSupabaseProfile {
  user: AuthUser;
  googleAvatarUrl: string | null;
  hasCustomAvatar: boolean;
}

function buildDemoUser(): AuthUser {
  return {
    id: 'demo-user-local',
    email: 'demo@narauang.app',
    displayName: readDemoNickname(),
    avatarUrl: readDemoAvatar(),
    mode: 'demo',
  };
}

function mapSupabaseProfile(sbUser: SupabaseUser): MappedSupabaseProfile {
  const metadata = sbUser.user_metadata ?? {};
  const displayName =
    (typeof metadata.display_name === 'string' &&
      metadata.display_name.trim()) ||
    (typeof metadata.full_name === 'string' && metadata.full_name.trim()) ||
    (typeof metadata.name === 'string' && metadata.name.trim()) ||
    sbUser.email?.split('@')[0] ||
    'Pengguna Narauang';

  const customAvatarUrl =
    typeof metadata.custom_avatar_url === 'string' &&
    metadata.custom_avatar_url.trim()
      ? metadata.custom_avatar_url.trim()
      : null;

  const googleAvatarUrl =
    (typeof metadata.avatar_url === 'string' && metadata.avatar_url) ||
    (typeof metadata.picture === 'string' && metadata.picture) ||
    null;

  return {
    user: {
      id: sbUser.id,
      email: sbUser.email ?? '',
      displayName,
      avatarUrl: customAvatarUrl ?? googleAvatarUrl,
      mode: 'supabase',
    },
    googleAvatarUrl,
    hasCustomAvatar: Boolean(customAvatarUrl),
  };
}

function areAuthUsersEqual(a: AuthUser | null, b: AuthUser | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.id === b.id &&
    a.email === b.email &&
    a.displayName === b.displayName &&
    a.avatarUrl === b.avatarUrl &&
    a.mode === b.mode
  );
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
  const [googleAvatarUrl, setGoogleAvatarUrl] = useState<string | null>(null);
  const [hasCustomAvatar, setHasCustomAvatar] = useState<boolean>(false);
  const [mode, setMode] = useState<AuthMode | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const applySupabaseUser = useCallback((sbUser: SupabaseUser) => {
    const mapped = mapSupabaseProfile(sbUser);
    setUser((prev) => (areAuthUsersEqual(prev, mapped.user) ? prev : mapped.user));
    setGoogleAvatarUrl(mapped.googleAvatarUrl);
    setHasCustomAvatar(mapped.hasCustomAvatar);
    setMode('supabase');
  }, []);

  const applyDemoUser = useCallback(() => {
    const demoUser = buildDemoUser();
    setUser((prev) => (areAuthUsersEqual(prev, demoUser) ? prev : demoUser));
    setGoogleAvatarUrl(null);
    setHasCustomAvatar(Boolean(demoUser.avatarUrl));
    setMode('demo');
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function bootstrapAuth() {
      if (!supabase) {
        if (readDemoFlag()) {
          if (isMounted) {
            applyDemoUser();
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
          applySupabaseUser(session.user);
        } else if (readDemoFlag()) {
          applyDemoUser();
        } else {
          setUser(null);
          setGoogleAvatarUrl(null);
          setHasCustomAvatar(false);
          setMode(null);
        }
      } catch {
        if (!isMounted) return;
        if (readDemoFlag()) {
          applyDemoUser();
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
        applySupabaseUser(session.user);
        setIsLoading(false);
      } else if (!readDemoFlag()) {
        setUser(null);
        setGoogleAvatarUrl(null);
        setHasCustomAvatar(false);
        setMode(null);
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [applyDemoUser, applySupabaseUser]);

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
    clearPageCache();
    writeDemoFlag(true);
    applyDemoUser();
    setIsLoading(false);
  }, [applyDemoUser]);

  const signOut = useCallback(async () => {
    setAuthError(null);
    clearPageCache();
    writeDemoFlag(false);

    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setAuthError(error.message);
      }
    }

    setUser(null);
    setGoogleAvatarUrl(null);
    setHasCustomAvatar(false);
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
          applySupabaseUser(data.user);
        } else {
          setUser((prev) => (prev ? { ...prev, displayName: trimmed } : prev));
        }
        return;
      }

      throw new Error('Sesi autentikasi tidak ditemukan.');
    },
    [mode, applySupabaseUser],
  );

  const updateAvatar = useCallback(
    async (nextAvatarUrl: string | null) => {
      const normalized =
        nextAvatarUrl && nextAvatarUrl.trim() ? nextAvatarUrl.trim() : null;

      if (mode === 'demo') {
        writeDemoAvatar(normalized);
        setHasCustomAvatar(Boolean(normalized));
        setUser((prev) => (prev ? { ...prev, avatarUrl: normalized } : prev));
        return;
      }

      if (mode === 'supabase' && supabase) {
        const { data, error } = await supabase.auth.updateUser({
          data: { custom_avatar_url: normalized },
        });
        if (error) {
          throw new Error(error.message);
        }
        if (data.user) {
          applySupabaseUser(data.user);
        } else {
          setHasCustomAvatar(Boolean(normalized));
          setUser((prev) =>
            prev
              ? { ...prev, avatarUrl: normalized ?? googleAvatarUrl }
              : prev,
          );
        }
        return;
      }

      throw new Error('Sesi autentikasi tidak ditemukan.');
    },
    [mode, applySupabaseUser, googleAvatarUrl],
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
      googleAvatarUrl,
      hasCustomAvatar,
      updateDisplayName,
      updateAvatar,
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
      googleAvatarUrl,
      hasCustomAvatar,
      updateDisplayName,
      updateAvatar,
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
