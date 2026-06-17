import { useEffect } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { AppLayout } from '@/components/layout/AppLayout'
import { Toaster } from '@/components/ui/Toaster'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { Spinner } from '@/components/ui/EmptyState'
import { startReminderChecker, supportsNotifications } from '@/lib/notifications'
import { useUIStore } from '@/store/uiStore'

import { LoginPage } from '@/pages/LoginPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { SalesPage } from '@/pages/SalesPage'
import { NewSalePage } from '@/pages/NewSalePage'
import { SaleDetailPage } from '@/pages/SaleDetailPage'
import { DebtPage } from '@/pages/DebtPage'
import { CustomerDetailPage } from '@/pages/CustomerDetailPage'
import { ProductsPage } from '@/pages/ProductsPage'
import { ExpensesPage } from '@/pages/ExpensesPage'
import { ReportsPage } from '@/pages/ReportsPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { MorePage } from '@/pages/MorePage'
import { RemindersPage } from '@/pages/RemindersPage'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user)
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return <>{children}</>
}

function Bootstrap({ children }: { children: React.ReactNode }) {
  const status = useAuthStore((s) => s.status)
  const refresh = useAuthStore((s) => s.refresh)
  const notiEnabled = useUIStore((s) => s.notificationsEnabled)

  useEffect(() => {
    refresh()
  }, [refresh])

  // Start periodic reminder checker when notifications are enabled
  useEffect(() => {
    if (!notiEnabled || !supportsNotifications()) return
    if (Notification.permission !== 'granted') return
    const stop = startReminderChecker()
    return stop
  }, [notiEnabled])

  if (status === 'loading') {
    return (
      <div className="grid min-h-dvh place-items-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 text-2xl font-black text-white">
            Z
          </div>
          <Spinner />
        </div>
      </div>
    )
  }
  return <>{children}</>
}

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Bootstrap>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            {/* Full-screen flows (no bottom nav) */}
            <Route
              element={
                <RequireAuth>
                  <Outlet />
                </RequireAuth>
              }
            >
              <Route path="/sales/new" element={<NewSalePage />} />
              <Route path="/sales/:id" element={<SaleDetailPage />} />
              <Route path="/debt/:id" element={<CustomerDetailPage />} />
            </Route>

            {/* Tabbed app shell */}
            <Route
              element={
                <RequireAuth>
                  <AppLayout />
                </RequireAuth>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="/sales" element={<SalesPage />} />
              <Route path="/debt" element={<DebtPage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/expenses" element={<ExpensesPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/more" element={<MorePage />} />
              <Route path="/reminders" element={<RemindersPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Bootstrap>
        <Toaster />
      </BrowserRouter>
    </ErrorBoundary>
  )
}
