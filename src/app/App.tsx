import { AuthProvider } from '../features/auth/AuthContext';
import { RepositoryProvider } from '../repositories/RepositoryContext';
import { AppRouter } from './router';
import { ThemeProvider } from './ThemeProvider';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RepositoryProvider>
          <AppRouter />
        </RepositoryProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
