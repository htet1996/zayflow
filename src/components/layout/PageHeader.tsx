import { useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { ChevronLeft } from '@/components/ui/icons'

interface PageHeaderProps {
  title: ReactNode
  subtitle?: ReactNode
  back?: boolean
  onBack?: () => void
  right?: ReactNode
}

// Detail-screen header with a back affordance. Sticky so actions stay reachable.
export function PageHeader({ title, subtitle, back = true, onBack, right }: PageHeaderProps) {
  const navigate = useNavigate()
  return (
    <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur top-safe">
      <div className="flex items-center gap-2 px-2 py-2.5">
        {back && (
          <button
            onClick={() => (onBack ? onBack() : navigate(-1))}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-slate-100"
            aria-label="Back"
          >
            <ChevronLeft size={24} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold text-slate-800">{title}</h1>
          {subtitle && <p className="truncate text-xs text-slate-400">{subtitle}</p>}
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
    </header>
  )
}
