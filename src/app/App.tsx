import { MotionConfig } from 'framer-motion';
import { AuthProvider } from '../features/auth/AuthContext';
import { RepositoryProvider } from '../repositories/RepositoryContext';
import { AppRouter } from './router';
import { ThemeProvider } from './ThemeProvider';
import { ToastProvider } from './ToastProvider';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <RepositoryProvider>
              <AppRouter />
            </RepositoryProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
