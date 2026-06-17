import { clsx } from 'clsx'
import { forwardRef } from 'react'
import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  ReactNode,
} from 'react'

interface FieldWrapProps {
  label?: ReactNode
  hint?: ReactNode
  error?: string
  required?: boolean
  children: ReactNode
  className?: string
}

export function FieldWrap({ label, hint, error, required, children, className }: FieldWrapProps) {
  return (
    <div className={className}>
      {label && (
        <label className="label">
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1 text-sm text-red-500">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-slate-400">{hint}</p>
      ) : null}
    </div>
  )
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: ReactNode
  hint?: ReactNode
  error?: string
  wrapClassName?: string
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, hint, error, required, wrapClassName, className, ...rest },
  ref,
) {
  return (
    <FieldWrap
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={wrapClassName}
    >
      <input
        ref={ref}
        className={clsx('field', error && 'border-red-400 focus:border-red-400 focus:ring-red-400/20', className)}
        required={required}
        {...rest}
      />
    </FieldWrap>
  )
})

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: ReactNode
  hint?: ReactNode
  error?: string
  wrapClassName?: string
  children: ReactNode
}

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField(
  { label, hint, error, required, wrapClassName, className, children, ...rest },
  ref,
) {
  return (
    <FieldWrap label={label} hint={hint} error={error} required={required} className={wrapClassName}>
      <select ref={ref} className={clsx('field appearance-none pr-9', className)} required={required} {...rest}>
        {children}
      </select>
    </FieldWrap>
  )
})

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: ReactNode
  hint?: ReactNode
  error?: string
  wrapClassName?: string
}

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextAreaField(
  { label, hint, error, required, wrapClassName, className, ...rest },
  ref,
) {
  return (
    <FieldWrap label={label} hint={hint} error={error} required={required} className={wrapClassName}>
      <textarea ref={ref} className={clsx('field min-h-[88px] resize-none', className)} {...rest} />
    </FieldWrap>
  )
})
