import { Outlet } from 'react-router-dom'
import { BottomNav } from './BottomNav'
import { OfflineBanner } from './OfflineBanner'
import { PwaPrompts } from './PwaPrompts'

// Shell for all authenticated screens: offline banner, routed content, and the
// fixed bottom navigation. Content area reserves space for the nav bar.
export function AppLayout() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-slate-50">
      <OfflineBanner />
      <main className="flex-1 pb-safe-nav">
        <Outlet />
      </main>
      <BottomNav />
      <PwaPrompts />
    </div>
  )
}
