import { clsx } from 'clsx'
import type { HTMLAttributes, ReactNode } from 'react'

export function Card({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={clsx('card', className)} {...rest}>
      {children}
    </div>
  )
}

export function CardSection({
  title,
  action,
  className,
  children,
}: {
  title?: ReactNode
  action?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section className={clsx('space-y-3', className)}>
      {(title || action) && (
        <div className="flex items-center justify-between px-1">
          {title && <h2 className="text-sm font-semibold text-slate-500">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
