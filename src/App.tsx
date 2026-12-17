import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AppLayout } from '@/components/layout/AppLayout';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { DashboardPage } from '@/pages/Dashboard/DashboardPage';
import { LoginPage } from '@/pages/Login/LoginPage';

const ResetPasswordPage = lazy(() =>
  import('@/pages/Login/ResetPasswordPage').then((m) => ({
    default: m.ResetPasswordPage,
  })),
);
const StudentsPage = lazy(() =>
  import('@/pages/Students/StudentsPage').then((m) => ({
    default: m.StudentsPage,
  })),
);
const StudentDetailPage = lazy(() =>
  import('@/pages/Students/StudentDetailPage').then((m) => ({
    default: m.StudentDetailPage,
  })),
);
const MembershipsPage = lazy(() =>
  import('@/pages/Memberships/MembershipsPage').then((m) => ({
    default: m.MembershipsPage,
  })),
);
const ExpirationsPage = lazy(() =>
  import('@/pages/Expirations/ExpirationsPage').then((m) => ({
    default: m.ExpirationsPage,
  })),
);
const PaymentsPage = lazy(() =>
  import('@/pages/Payments/PaymentsPage').then((m) => ({
    default: m.PaymentsPage,
  })),
);
const ReportsPage = lazy(() =>
  import('@/pages/Reports/ReportsPage').then((m) => ({
    default: m.ReportsPage,
  })),
);
const SettingsPage = lazy(() =>
  import('@/pages/Settings/SettingsPage').then((m) => ({
    default: m.SettingsPage,
  })),
);

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/restablecer-contrasena"
                element={
                  <Suspense fallback={<LoadingSpinner label="Cargando..." />}>
                    <ResetPasswordPage />
                  </Suspense>
                }
              />

              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/alumnos" element={<StudentsPage />} />
                  <Route path="/alumnos/:id" element={<StudentDetailPage />} />
                  <Route path="/membresias" element={<MembershipsPage />} />
                  <Route path="/vencimientos" element={<ExpirationsPage />} />
                  <Route path="/pagos" element={<PaymentsPage />} />
                  <Route path="/reportes" element={<ReportsPage />} />
                  <Route path="/configuracion" element={<SettingsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
