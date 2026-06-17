import { clsx } from 'clsx'
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { XIcon } from './icons'

interface SheetProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children: ReactNode
  footer?: ReactNode
  /** Constrain height; body scrolls. Default true. */
  scroll?: boolean
}

// Mobile-first bottom sheet. Slides up, dims the page, traps body scroll, and
// closes on backdrop tap or Escape. Centered as a dialog on larger screens.
export function Sheet({ open, onClose, title, children, footer, scroll = true }: SheetProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-slate-900/40 animate-fade-in" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={clsx(
          'relative z-10 w-full max-w-md animate-slide-up rounded-t-2xl bg-white shadow-2xl',
          'sm:rounded-2xl sm:mx-4',
          'flex max-h-[92vh] flex-col',
        )}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="text-base font-semibold text-slate-800">{title}</h2>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full text-slate-400 hover:bg-slate-100"
            aria-label="Close"
          >
            <XIcon size={20} />
          </button>
        </div>
        <div className={clsx('px-4 py-4', scroll && 'overflow-y-auto')}>{children}</div>
        {footer && <div className="border-t border-slate-100 px-4 py-3 bottom-safe">{footer}</div>}
      </div>
    </div>
  )
}

// Simple yes/no confirmation built on the sheet.
export function ConfirmSheet({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  cancelLabel,
  danger,
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: ReactNode
  message?: ReactNode
  confirmLabel: string
  cancelLabel: string
  danger?: boolean
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {message && <p className="text-sm text-slate-500 my-text">{message}</p>}
      <div className="mt-5 flex gap-3">
        <button
          onClick={onClose}
          className="h-11 flex-1 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50"
        >
          {cancelLabel}
        </button>
        <button
          onClick={() => {
            onConfirm()
            onClose()
          }}
          className={clsx(
            'h-11 flex-1 rounded-xl font-semibold text-white',
            danger ? 'bg-red-600 hover:bg-red-700' : 'bg-brand-600 hover:bg-brand-700',
          )}
        >
          {confirmLabel}
        </button>
      </div>
    </Sheet>
  )
}
