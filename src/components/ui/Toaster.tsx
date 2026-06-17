import { clsx } from 'clsx'
import { useToastStore } from '@/store/toastStore'
import { CheckIcon, XIcon, AlertIcon } from './icons'

const TONE = {
  success: { cls: 'bg-emerald-600', icon: <CheckIcon size={18} /> },
  error: { cls: 'bg-red-600', icon: <AlertIcon size={18} /> },
  info: { cls: 'bg-slate-800', icon: <AlertIcon size={18} /> },
}

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts)
  const dismiss = useToastStore((s) => s.dismiss)

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 px-4 pt-3 top-safe">
      {toasts.map((t) => (
        <div
          key={t.id}
          onClick={() => dismiss(t.id)}
          className={clsx(
            'pointer-events-auto flex w-full max-w-sm items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg animate-slide-up',
            TONE[t.tone].cls,
          )}
        >
          <span className="shrink-0">{TONE[t.tone].icon}</span>
          <span className="flex-1">{t.message}</span>
          <XIcon size={16} className="opacity-70" />
        </div>
      ))}
    </div>
  )
}
