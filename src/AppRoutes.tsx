import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import AppLayout from "@/app/(app)/layout";
import SubscriptionBlockedPage from "@/app/(app)/subscription-blocked/page";
import AdminCategoriesRedirectPage from "@/app/(app)/admin/categories/page";
import ForgotPasswordPage from "@/app/(auth)/forgot-password/page";
import LoginPage from "@/app/(auth)/login/page";
import RegisterPage from "@/app/(auth)/register/page";
import ResetPasswordPage from "@/app/(auth)/reset-password/page";
import AuthCallbackPage from "@/app/auth/callback/AuthCallbackPage";
import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";
import { AdminGuard, GuestOnly, RequireAuth } from "@/components/auth/RouteGuards";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import PageLoading from "@/components/ui/PageLoading";

const DashboardPage = lazy(() => import("@/app/(app)/dashboard/page"));
const ExpensesPage = lazy(() => import("@/app/(app)/expenses/page"));
const PlanPage = lazy(() => import("@/app/(app)/plan/page"));
const ReportsPage = lazy(() => import("@/app/(app)/reports/page"));
const WalletsPage = lazy(() => import("@/app/(app)/wallets/page"));
const InvestmentsPage = lazy(() => import("@/app/(app)/investments/page"));
const CategoriesPage = lazy(() => import("@/app/(app)/categories/page"));
const DebtsPage = lazy(() => import("@/app/(app)/debts/page"));
const FriendsPage = lazy(() => import("@/app/(app)/friends/page"));
const SavingsPage = lazy(() => import("@/app/(app)/savings/page"));
const GuidePage = lazy(() => import("@/app/(app)/guide/page"));
const AccountPage = lazy(() => import("@/app/(app)/account/page"));
const AdminSettingsPage = lazy(() => import("@/app/(app)/admin/settings/page"));

function LazyPageFallback() {
  const t = useTranslations();
  return <PageLoading label={t("offline.loadingPage")} />;
}

function LazyPage({ children }: { children: ReactNode }) {
  return <Suspense fallback={<LazyPageFallback />}>{children}</Suspense>;
}

function ProtectedApp() {
  return (
    <RequireAuth>
      <AppLayout>
        <Outlet />
      </AppLayout>
    </RequireAuth>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route
        path="/login"
        element={
          <GuestOnly>
            <LoginPage />
          </GuestOnly>
        }
      />
      <Route
        path="/register"
        element={
          <GuestOnly>
            <RegisterPage />
          </GuestOnly>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <GuestOnly>
            <ForgotPasswordPage />
          </GuestOnly>
        }
      />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      <Route element={<ProtectedApp />}>
        <Route
          path="/dashboard"
          element={
            <LazyPage>
              <DashboardPage />
            </LazyPage>
          }
        />
        <Route
          path="/guide"
          element={
            <LazyPage>
              <GuidePage />
            </LazyPage>
          }
        />
        <Route
          path="/expenses"
          element={
            <LazyPage>
              <ExpensesPage />
            </LazyPage>
          }
        />
        <Route
          path="/wallets"
          element={
            <LazyPage>
              <WalletsPage />
            </LazyPage>
          }
        />
        <Route
          path="/plan"
          element={
            <LazyPage>
              <PlanPage />
            </LazyPage>
          }
        />
        <Route
          path="/reports"
          element={
            <LazyPage>
              <ReportsPage />
            </LazyPage>
          }
        />
        <Route
          path="/investments"
          element={
            <LazyPage>
              <InvestmentsPage />
            </LazyPage>
          }
        />
        <Route
          path="/savings"
          element={
            <LazyPage>
              <SavingsPage />
            </LazyPage>
          }
        />
        <Route
          path="/debts"
          element={
            <LazyPage>
              <DebtsPage />
            </LazyPage>
          }
        />
        <Route
          path="/friends"
          element={
            <LazyPage>
              <FriendsPage />
            </LazyPage>
          }
        />
        <Route
          path="/categories"
          element={
            <LazyPage>
              <CategoriesPage />
            </LazyPage>
          }
        />
        <Route
          path="/account"
          element={
            <LazyPage>
              <AccountPage />
            </LazyPage>
          }
        />
        <Route path="/subscription-blocked" element={<SubscriptionBlockedPage />} />
        <Route
          path="/admin/settings"
          element={
            <AdminGuard>
              <LazyPage>
                <AdminSettingsPage />
              </LazyPage>
            </AdminGuard>
          }
        />
        <Route path="/admin/categories" element={<AdminCategoriesRedirectPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
