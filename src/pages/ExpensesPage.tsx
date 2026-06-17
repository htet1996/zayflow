import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AppBar } from '@/components/layout/AppBar'
import { Page } from '@/components/layout/Page'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Fab } from '@/components/ui/Fab'
import { Sheet, ConfirmSheet } from '@/components/ui/Sheet'
import { clsx } from 'clsx'
import { TextField, TextAreaField, SelectField } from '@/components/ui/Field'
import { MoneyField } from '@/components/ui/MoneyField'
import { useI18n, useMoney } from '@/i18n/I18nContext'
import { useUIStore } from '@/store/uiStore'
import { useAuthStore } from '@/store/authStore'
import { useExpenses } from '@/hooks/useData'
import {
  createExpense,
  updateExpense,
  deleteExpense,
  EXPENSE_CATEGORIES,
} from '@/data/expensesRepo'
import { sumExpenses, expensesInRange } from '@/data/reportsRepo'
import { rangeToday, rangeThisMonth, formatDate, formatDateInput } from '@/lib/date'
import { toast } from '@/store/toastStore'
import { ReceiptIcon, PlusIcon, TrashIcon } from '@/components/ui/icons'
import type { Expense, PaymentMethod } from '@/lib/types'

export function ExpensesPage() {
  const { t, lang } = useI18n()
  const money = useMoney()
  const expenses = useExpenses()
  const [params, setParams] = useSearchParams()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Expense | undefined>()

  useEffect(() => {
    if (params.get('new') === '1') {
      setFormOpen(true)
      params.delete('new')
      setParams(params, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const todayTotal = useMemo(() => sumExpenses(expensesInRange(expenses, rangeToday())), [expenses])
  const monthTotal = useMemo(() => sumExpenses(expensesInRange(expenses, rangeThisMonth())), [expenses])

  const groups = useMemo(() => {
    const map = new Map<number, Expense[]>()
    for (const e of expenses) {
      const d = new Date(e.date)
      const key = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
      const list = map.get(key) ?? []
      list.push(e)
      map.set(key, list)
    }
    return Array.from(map.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([day, items]) => ({ day, items, total: sumExpenses(items) }))
  }, [expenses])

  function openAdd() {
    setEditing(undefined)
    setFormOpen(true)
  }
  function openEdit(e: Expense) {
    setEditing(e)
    setFormOpen(true)
  }

  return (
    <>
      <AppBar title={t('expenses.title')} />
      <Page>
        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4">
            <p className="text-xs text-slate-400">{t('expenses.todayTotal')}</p>
            <p className="mt-1 text-lg font-bold text-red-500">{money(todayTotal)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-400">{t('expenses.monthlyTotal')}</p>
            <p className="mt-1 text-lg font-bold text-slate-800">{money(monthTotal)}</p>
          </Card>
        </div>

        {groups.length === 0 ? (
          <Card>
            <EmptyState
              icon={<ReceiptIcon size={28} />}
              title={t('expenses.noExpenses')}
              description={t('expenses.noExpensesHint')}
              action={
                <button onClick={openAdd} className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white">
                  {t('expenses.addExpense')}
                </button>
              }
            />
          </Card>
        ) : (
          groups.map((g) => (
            <div key={g.day} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <p className="text-xs font-semibold text-slate-400">{formatDate(g.day, lang)}</p>
                <p className="text-xs font-semibold text-red-400">−{money(g.total)}</p>
              </div>
              <Card className="divide-y divide-slate-50">
                {g.items.map((e) => (
                  <button
                    key={e.id}
                    onClick={() => openEdit(e)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-slate-50"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-red-50 text-red-500">
                      <ReceiptIcon size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">{e.category}</p>
                      <p className="truncate text-xs text-slate-400">
                        {t(`pay.${e.method}`)} {e.note ? `• ${e.note}` : ''}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-red-500">−{money(e.amount)}</span>
                  </button>
                ))}
              </Card>
            </div>
          ))
        )}
      </Page>

      <Fab icon={<PlusIcon size={22} />} label={t('expenses.addExpense')} onClick={openAdd} />
      <ExpenseFormSheet open={formOpen} onClose={() => setFormOpen(false)} expense={editing} />
    </>
  )
}

function ExpenseFormSheet({
  open,
  onClose,
  expense,
}: {
  open: boolean
  onClose: () => void
  expense?: Expense
}) {
  const { t } = useI18n()
  const currency = useUIStore((s) => s.currencySymbol)
  const user = useAuthStore((s) => s.user)
  const editing = !!expense

  const [category, setCategory] = useState('')
  const [amount, setAmount] = useState(0)
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [date, setDate] = useState(formatDateInput(Date.now()))
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (!open) return
    setCategory(expense?.category ?? '')
    setAmount(expense?.amount ?? 0)
    setMethod(expense?.method ?? 'cash')
    setDate(formatDateInput(expense?.date ?? Date.now()))
    setNote(expense?.note ?? '')
  }, [open, expense])

  async function save() {
    if (!category.trim() || amount <= 0) {
      toast.error(t('common.required'))
      return
    }
    setBusy(true)
    try {
      const input = { category, amount, method, date: new Date(date).getTime(), note }
      if (editing) await updateExpense(expense!.id, input)
      else await createExpense(user!.businessId, user!.id, input)
      toast.success(t('expenses.expenseSaved'))
      onClose()
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    await deleteExpense(expense!.id)
    toast.success(t('common.deleted'))
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={editing ? t('expenses.editExpense') : t('expenses.addExpense')}
      footer={
        <Button fullWidth size="lg" loading={busy} onClick={save}>
          {t('common.save')}
        </Button>
      }
    >
      <div className="space-y-3">
        <MoneyField label={t('common.amount')} value={amount} onValueChange={setAmount} suffix={currency} autoFocus required />

        <div>
          <p className="label">{t('common.category')}</p>
          <div className="flex flex-wrap gap-2">
            {EXPENSE_CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={clsx(
                  'rounded-full px-3 py-1.5 text-sm font-medium',
                  category === c ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600',
                )}
              >
                {c}
              </button>
            ))}
          </div>
          <input
            className="field mt-2"
            placeholder={t('common.category')}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <SelectField label={t('common.method')} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
            <option value="cash">{t('pay.cash')}</option>
            <option value="qr">{t('pay.qr')}</option>
            <option value="bank">{t('pay.bank')}</option>
          </SelectField>
          <TextField label={t('common.date')} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        <TextAreaField label={t('common.note')} placeholder={t('common.optional')} value={note} onChange={(e) => setNote(e.target.value)} />

        {editing && (
          <button
            onClick={() => setConfirmDelete(true)}
            className="flex w-full items-center justify-center gap-2 py-2 text-sm font-semibold text-red-500"
          >
            <TrashIcon size={18} />
            {t('common.delete')}
          </button>
        )}
      </div>

      <ConfirmSheet
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={remove}
        title={t('common.delete')}
        message={t('common.deleteConfirm')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        danger
      />
    </Sheet>
  )
}
