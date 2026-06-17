import { clsx } from 'clsx'
import type { ReactNode } from 'react'

type Tone = 'brand' | 'green' | 'amber' | 'red' | 'blue' | 'slate'

const TONES: Record<Tone, { bg: string; icon: string; value: string }> = {
  brand: { bg: 'bg-brand-50', icon: 'text-brand-600 bg-brand-100', value: 'text-brand-700' },
  green: { bg: 'bg-emerald-50', icon: 'text-emerald-600 bg-emerald-100', value: 'text-emerald-700' },
  amber: { bg: 'bg-amber-50', icon: 'text-amber-600 bg-amber-100', value: 'text-amber-700' },
  red: { bg: 'bg-red-50', icon: 'text-red-600 bg-red-100', value: 'text-red-700' },
  blue: { bg: 'bg-blue-50', icon: 'text-blue-600 bg-blue-100', value: 'text-blue-700' },
  slate: { bg: 'bg-slate-50', icon: 'text-slate-600 bg-slate-100', value: 'text-slate-800' },
}

interface StatCardProps {
  label: ReactNode
  value: ReactNode
  sub?: ReactNode
  icon?: ReactNode
  tone?: Tone
  onClick?: () => void
  className?: string
}

export function StatCard({ label, value, sub, icon, tone = 'brand', onClick, className }: StatCardProps) {
  const t = TONES[tone]
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp
      onClick={onClick}
      className={clsx(
        'card flex flex-col gap-2 p-4 text-left',
        onClick && 'active:scale-[0.98] transition-transform',
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-slate-500">{label}</span>
        {icon && (
          <span className={clsx('grid h-8 w-8 place-items-center rounded-lg', t.icon)}>{icon}</span>
        )}
      </div>
      <div className={clsx('text-xl font-bold tracking-tight', t.value)}>{value}</div>
      {sub && <div className="text-xs text-slate-400">{sub}</div>}
    </Comp>
  )
}
