import { clsx } from 'clsx'
import { useEffect, useState } from 'react'
import { FieldWrap } from './Field'
import { formatNumber, parseMoney } from '@/lib/money'
import type { ReactNode } from 'react'

interface MoneyFieldProps {
  label?: ReactNode
  hint?: ReactNode
  error?: string
  required?: boolean
  value: number
  onValueChange: (n: number) => void
  placeholder?: string
  suffix?: string
  wrapClassName?: string
  className?: string
  autoFocus?: boolean
  disabled?: boolean
  min?: number
}

// Numeric money input with live thousands grouping. Keeps a separate text state
// so partially-typed values aren't clobbered while editing.
export function MoneyField({
  label,
  hint,
  error,
  required,
  value,
  onValueChange,
  placeholder = '0',
  suffix,
  wrapClassName,
  className,
  autoFocus,
  disabled,
}: MoneyFieldProps) {
  const [text, setText] = useState(value ? formatNumber(value) : '')

  // Reflect external value changes (e.g. reset) without fighting active typing.
  useEffect(() => {
    const parsed = parseMoney(text)
    if (parsed !== value) setText(value ? formatNumber(value) : '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return (
    <FieldWrap label={label} hint={hint} error={error} required={required} className={wrapClassName}>
      <div className="relative">
        <input
          className={clsx('field', suffix && 'pr-12', error && 'border-red-400', className)}
          inputMode="numeric"
          autoFocus={autoFocus}
          disabled={disabled}
          placeholder={placeholder}
          value={text}
          onChange={(e) => {
            const raw = e.target.value
            const n = parseMoney(raw)
            setText(raw === '' ? '' : formatNumber(n))
            onValueChange(n)
          }}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-400">
            {suffix}
          </span>
        )}
      </div>
    </FieldWrap>
  )
}
