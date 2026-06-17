import { clsx } from 'clsx'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface FabProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ReactNode
  label?: string
}

// Floating action button anchored above the bottom nav. With a label it becomes
// an extended FAB (clearer for non-technical users).
export function Fab({ icon, label, className, ...rest }: FabProps) {
  return (
    <button
      className={clsx(
        'fixed bottom-[5.25rem] right-4 z-40 flex items-center gap-2 rounded-full bg-brand-600 px-5 text-white shadow-lg shadow-brand-600/30',
        'h-14 font-semibold active:scale-95 transition-transform',
        className,
      )}
      {...rest}
    >
      {icon}
      {label && <span>{label}</span>}
    </button>
  )
}
