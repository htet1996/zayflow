import { useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Sheet, ConfirmSheet } from '@/components/ui/Sheet'
import { Spinner, EmptyState } from '@/components/ui/EmptyState'
import { MoneyField } from '@/components/ui/MoneyField'
import { TextField, SelectField } from '@/components/ui/Field'
import { CustomerFormSheet } from './CustomerFormSheet'
import { useI18n, useMoney } from '@/i18n/I18nContext'
import { useUIStore } from '@/store/uiStore'
import { useAuthStore } from '@/store/authStore'
import { useCustomers, useSales, usePayments } from '@/hooks/useData'
import { computeBalances, saleCredit } from '@/data/debtRepo'
import { addPayment } from '@/data/paymentsRepo'
import { deleteCustomer } from '@/data/customersRepo'
import { toast } from '@/store/toastStore'
import { formatDate, daysOverdue } from '@/lib/date'
import {
  PhoneIcon,
  WalletIcon,
  EditIcon,
  TrashIcon,
  CartIcon,
  CoinsIcon,
} from '@/components/ui/icons'
import type { PaymentMethod } from '@/lib/types'

interface TimelineItem {
  id: string
  kind: 'sale' | 'payment'
  at: number
  title: string
  amount: number
  meta?: string
  overdue?: number
}

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { t, lang } = useI18n()
  const money = useMoney()
  const currency = useUIStore((s) => s.currencySymbol)
  const user = useAuthStore((s) => s.user)

  const customers = useCustomers()
  const sales = useSales()
  const payments = usePayments()

  const customer = customers.find((c) => c.id === id)
  const balances = useMemo(() => computeBalances(sales, payments), [sales, payments])
  const balance = id ? balances.get(id) ?? 0 : 0

  const custSales = useMemo(() => sales.filter((s) => s.customerId === id), [sales, id])
  const custPayments = useMemo(() => payments.filter((p) => p.customerId === id), [payments, id])

  const timeline = useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = []
    for (const s of custSales) {
      const credit = saleCredit(s)
      items.push({
        id: s.id,
        kind: 'sale',
        at: s.createdAt,
        title: `${t('debt.sale')} ${s.invoiceNo}`,
        amount: s.total,
        meta: credit > 0 ? `${t('debt.owesYou')} ${money(credit)}` : t('status.paid'),
        overdue: credit > 0 && s.dueDate ? daysOverdue(s.dueDate) : undefined,
      })
    }
    for (const p of custPayments) {
      items.push({
        id: p.id,
        kind: 'payment',
        at: p.createdAt,
        title: t('debt.payment'),
        amount: p.amount,
        meta: p.note,
      })
    }
    return items.sort((a, b) => b.at - a.at)
  }, [custSales, custPayments, t, money])

  const [payOpen, setPayOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [payAmount, setPayAmount] = useState(0)
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash')
  const [payNote, setPayNote] = useState('')
  const [paying, setPaying] = useState(false)

  if (customers.length > 0 && !customer) {
    return (
      <div>
        <PageHeader title={t('debt.customerDetail')} />
        <p className="p-8 text-center text-slate-400">{t('reports.noData')}</p>
      </div>
    )
  }
  if (!customer) return <Spinner label={t('common.loading')} />

  function openPay() {
    setPayAmount(balance)
    setPayMethod('cash')
    setPayNote('')
    setPayOpen(true)
  }

  async function submitPayment() {
    if (payAmount <= 0) {
      toast.error(t('common.required'))
      return
    }
    setPaying(true)
    try {
      await addPayment({
        businessId: user!.businessId,
        customerId: customer!.id,
        amount: payAmount,
        method: payMethod,
        note: payNote,
        createdBy: user!.id,
      })
      toast.success(t('debt.paymentRecorded'))
      setPayOpen(false)
    } finally {
      setPaying(false)
    }
  }

  async function removeCustomer() {
    await deleteCustomer(customer!.id)
    toast.success(t('common.deleted'))
    navigate('/debt', { replace: true })
  }

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-slate-50">
      <PageHeader
        title={customer.name}
        subtitle={customer.phone}
        right={
          <div className="flex">
            <button
              onClick={() => setEditOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-full text-slate-400 hover:bg-slate-100"
              aria-label={t('common.edit')}
            >
              <EditIcon size={19} />
            </button>
            <button
              onClick={() => setConfirmDelete(true)}
              className="grid h-10 w-10 place-items-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-500"
              aria-label={t('common.delete')}
            >
              <TrashIcon size={19} />
            </button>
          </div>
        }
      />

      <div className="space-y-4 p-4">
        <Card
          className={`p-5 text-white ${balance > 0 ? 'bg-gradient-to-br from-amber-500 to-amber-600' : 'bg-gradient-to-br from-emerald-500 to-emerald-600'}`}
        >
          <p className="text-sm opacity-90">{balance > 0 ? t('debt.owesYou') : t('debt.settled')}</p>
          <p className="mt-1 text-3xl font-black">{money(balance)}</p>
          <div className="mt-4 flex gap-2">
            {customer.phone && (
              <a
                href={`tel:${customer.phone}`}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/20 py-2.5 text-sm font-semibold backdrop-blur"
              >
                <PhoneIcon size={18} />
                {t('debt.call')}
              </a>
            )}
            <button
              onClick={openPay}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white py-2.5 text-sm font-semibold text-slate-800"
            >
              <WalletIcon size={18} />
              {t('debt.recordPayment')}
            </button>
          </div>
        </Card>

        <div>
          <p className="mb-2 px-1 text-sm font-semibold text-slate-500">{t('debt.history')}</p>
          {timeline.length === 0 ? (
            <Card>
              <EmptyState icon={<CartIcon size={26} />} title={t('debt.noHistory')} />
            </Card>
          ) : (
            <Card className="divide-y divide-slate-50">
              {timeline.map((item) => (
                <div key={`${item.kind}-${item.id}`} className="flex items-center gap-3 px-4 py-3">
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                      item.kind === 'payment' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {item.kind === 'payment' ? <CoinsIcon size={16} /> : <CartIcon size={16} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-700">{item.title}</p>
                    <p className="text-xs text-slate-400">
                      {formatDate(item.at, lang)}
                      {item.meta ? ` • ${item.meta}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`text-sm font-semibold ${item.kind === 'payment' ? 'text-emerald-600' : 'text-slate-800'}`}
                    >
                      {item.kind === 'payment' ? '+' : ''}
                      {money(item.amount)}
                    </span>
                    {item.overdue !== undefined && item.overdue > 0 && (
                      <div className="mt-0.5">
                        <Badge tone="red">
                          {t('debt.overdueBy')} {item.overdue} {t('debt.days')}
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>

      {/* Record payment */}
      <Sheet
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title={t('debt.recordPayment')}
        footer={
          <Button fullWidth size="lg" loading={paying} onClick={submitPayment}>
            {t('common.save')}
          </Button>
        }
      >
        <div className="space-y-3">
          <div className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
            {t('debt.owesYou')}: <span className="font-bold">{money(balance)}</span>
          </div>
          <MoneyField label={t('debt.paymentAmount')} value={payAmount} onValueChange={setPayAmount} suffix={currency} autoFocus />
          <SelectField label={t('common.method')} value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}>
            <option value="cash">{t('pay.cash')}</option>
            <option value="qr">{t('pay.qr')}</option>
            <option value="bank">{t('pay.bank')}</option>
          </SelectField>
          <TextField label={t('common.note')} placeholder={t('common.optional')} value={payNote} onChange={(e) => setPayNote(e.target.value)} />
        </div>
      </Sheet>

      <CustomerFormSheet open={editOpen} onClose={() => setEditOpen(false)} customer={customer} onSaved={() => setEditOpen(false)} />

      <ConfirmSheet
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={removeCustomer}
        title={t('debt.deleteCustomer')}
        message={t('common.deleteConfirm')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        danger
      />
    </div>
  )
}
