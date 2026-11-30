import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import WorkspaceLayout from './components/WorkspaceLayout';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ChangePassword = lazy(() => import('./pages/ChangePassword'));
const WorkspaceDashboard = lazy(() => import('./pages/WorkspaceDashboard'));
const ApplyPage = lazy(() => import('./pages/ApplyPage'));
const LoansPage = lazy(() => import('./pages/LoansPage'));
const StaffPage = lazy(() => import('./pages/StaffPage'));
const StaffCustomersPage = lazy(() => import('./pages/StaffCustomersPage'));
const StaffCustomerDetailPage = lazy(() => import('./pages/StaffCustomerDetailPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const BorrowerLoanDetail = lazy(() => import('./pages/BorrowerLoanDetail'));
const BorrowerRepayments = lazy(() => import('./pages/BorrowerRepayments'));
const UserAssistantPage = lazy(() => import('./pages/UserAssistantPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const InterestCalculator = lazy(() => import('./components/InterestCalculator'));
const PublicPageLayout = lazy(() => import('./components/landing/PublicPageLayout'));
const PreQualifyWidget = lazy(() => import('./components/landing/PreQualifyWidget'));
const LoanGrowthStepper = lazy(() => import('./components/landing/LoanGrowthStepper'));
const ThreeStepFlow = lazy(() => import('./components/landing/ThreeStepFlow'));
const UseCaseTabs = lazy(() => import('./components/landing/UseCaseTabs'));
const FAQAccordion = lazy(() => import('./components/landing/FAQAccordion'));

function ProtectedRoute() {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    const message = location.pathname === '/apply'
      ? 'An account is required to apply for a loan. Please sign in or create an account.'
      : '';
    return <Navigate to="/login" state={{ from: location, message }} replace />;
  }
  if (user.mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }
  return <Outlet />;
}

function RoleRoute({ roles }) {
  const { user } = useAuth();
  return roles.includes(user?.role) ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

function AppRoutes() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 p-8"><div className="mx-auto max-w-5xl space-y-4"><div className="h-10 animate-pulse rounded-lg bg-slate-200" /><div className="h-40 animate-pulse rounded-xl bg-slate-200" /></div></div>}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/check-limit"
          element={<PublicPageLayout><PreQualifyWidget /><LoanGrowthStepper /></PublicPageLayout>}
        />
        <Route path="/how-it-works" element={<PublicPageLayout><ThreeStepFlow /></PublicPageLayout>} />
        <Route path="/rates" element={<PublicPageLayout><UseCaseTabs /></PublicPageLayout>} />
        <Route path="/faqs" element={<PublicPageLayout><FAQAccordion /></PublicPageLayout>} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/change-password" element={<ChangePassword />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<WorkspaceLayout />}>
            <Route path="/dashboard" element={<WorkspaceDashboard />} />
            <Route path="/apply" element={<ApplyPage />} />
            <Route path="/loans" element={<LoansPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/calculator" element={<InterestCalculator />} />
            <Route path="/assistant" element={<UserAssistantPage showBorrowerNavbar={false} />} />
            <Route element={<RoleRoute roles={['STAFF', 'ADMIN']} />}>
              <Route path="/staff" element={<StaffPage />} />
              <Route path="/staff/customers" element={<StaffCustomersPage />} />
              <Route path="/staff/customers/:id" element={<StaffCustomerDetailPage />} />
            </Route>
            <Route element={<RoleRoute roles={['ADMIN']} />}>
              <Route path="/admin" element={<AdminPage />} />
            </Route>
          </Route>
          <Route element={<RoleRoute roles={['USER']} />}>
            <Route path="/portal/loans/:id" element={<BorrowerLoanDetail />} />
            <Route path="/portal/repayments" element={<BorrowerRepayments />} />
            <Route path="/portal/assistant" element={<UserAssistantPage />} />
          </Route>
        </Route>

        <Route path="/portal/apply" element={<Navigate to="/apply" replace />} />
        <Route path="/portal" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

function AppContent() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default function App() {
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
  const missingProductionApi = import.meta.env.PROD && !import.meta.env.VITE_API_URL?.trim();

  return (
    <ThemeProvider>
      <ToastProvider>
        {missingProductionApi && (
          <div role="alert" className="border-b border-amber-300 bg-amber-50 px-4 py-3 text-center text-sm font-medium text-amber-950">
            API connection is not configured. Set VITE_API_URL to the Render API origin in Vercel, then rebuild the site.
          </div>
        )}
        {googleClientId
          ? <GoogleOAuthProvider clientId={googleClientId}><AppContent /></GoogleOAuthProvider>
          : <AppContent />}
      </ToastProvider>
    </ThemeProvider>
  );
}
