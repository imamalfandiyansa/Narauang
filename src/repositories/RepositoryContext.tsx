import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useAuth } from '../features/auth/AuthContext';
import { supabase } from '../lib/supabase';
import type { INarauangRepository } from '../types';
import { DemoRepository } from './demo/DemoRepository';
import { SupabaseRepository } from './supabase/SupabaseRepository';

const RepositoryContext = createContext<INarauangRepository | null>(null);

export function RepositoryProvider({ children }: { children: ReactNode }) {
  const { user, mode } = useAuth();
  const userId = user?.id ?? null;

  const repository = useMemo<INarauangRepository | null>(() => {
    if (mode === 'demo') {
      return new DemoRepository();
    }

    if (mode === 'supabase' && userId && supabase) {
      return new SupabaseRepository(supabase, userId);
    }

    return null;
  }, [mode, userId]);

  return (
    <RepositoryContext.Provider value={repository}>
      {children}
    </RepositoryContext.Provider>
  );
}

export function useOptionalRepository(): INarauangRepository | null {
  return useContext(RepositoryContext);
}

export function useRepository(): INarauangRepository {
  const repository = useContext(RepositoryContext);
  if (!repository) {
    throw new Error(
      'useRepository harus dipanggil di dalam RepositoryProvider pada rute terautentikasi.',
    );
  }
  return repository;
}
