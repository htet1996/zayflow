import { clsx } from 'clsx'
import type { ReactNode } from 'react'

// Standard page content container — consistent horizontal padding + vertical
// rhythm across all screens.
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx('space-y-5 px-4 py-4', className)}>{children}</div>
}
