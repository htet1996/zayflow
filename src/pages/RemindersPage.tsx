import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { useI18n, useMoney } from '@/i18n/I18nContext'
import { useSales, useProducts, useCustomers } from '@/hooks/useData'
import { overdueDebts } from '@/data/debtRepo'
import { isLowStock } from '@/data/productsRepo'
import { AlertIcon, WalletIcon, BoxIcon, PhoneIcon, SparkleIcon, BellIcon } from '@/components/ui/icons'
import { sendReminderNotifications, supportsNotifications } from '@/lib/notifications'
import { toast } from '@/store/toastStore'

export function RemindersPage() {
  const { t } = useI18n()
  const money = useMoney()
  const navigate = useNavigate()
  const sales = useSales()
  const products = useProducts()
  const customers = useCustomers()

  const overdue = useMemo(() => overdueDebts(sales), [sales])
  const lowStock = useMemo(() => products.filter(isLowStock), [products])
  const customerName = (id?: string) => customers.find((c) => c.id === id)?.name
  const customerPhone = (id?: string) => customers.find((c) => c.id === id)?.phone

  async function handleNotify() {
    const count = await sendReminderNotifications()
    if (count > 0) {
      toast.success(`${t('reminders.notiSent')} (${count})`)
    } else {
      toast.success(t('reminders.allGood'))
    }
  }

  const nothing = overdue.length === 0 && lowStock.length === 0

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-slate-50">
      <PageHeader title={t('reminders.title')} />
      <div className="space-y-5 px-4 py-4">
        {/* Notification trigger */}
        {supportsNotifications() && Notification.permission === 'granted' && (
          <button
            onClick={handleNotify}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-50 py-3 text-sm font-semibold text-brand-700 active:bg-brand-100"
          >
            <BellIcon size={18} />
            {t('reminders.notiSend')}
          </button>
        )}

        {nothing && (
          <Card>
            <EmptyState icon={<SparkleIcon size={28} />} title={t('reminders.noReminders')} description={t('reminders.allGood')} />
          </Card>
        )}

        {overdue.length > 0 && (
          <div className="space-y-2">
            <p className="flex items-center gap-2 px-1 text-sm font-semibold text-slate-500">
              <AlertIcon size={16} className="text-red-500" />
              {t('reminders.dueDebts')} ({overdue.length})
            </p>
            <Card className="divide-y divide-slate-50">
              {overdue.map(({ sale, owed, overdueDays }) => (
                <div key={sale.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-red-50 text-red-500">
                    <WalletIcon size={18} />
                  </span>
                  <button onClick={() => navigate(`/debt/${sale.customerId}`)} className="min-w-0 flex-1 text-left">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {customerName(sale.customerId) ?? sale.invoiceNo}
                    </p>
                    <p className="text-xs text-slate-400">
                      {money(owed)} • <Badge tone="red">{t('debt.overdueBy')} {overdueDays} {t('debt.days')}</Badge>
                    </p>
                  </button>
                  {customerPhone(sale.customerId) && (
                    <a
                      href={`tel:${customerPhone(sale.customerId)}`}
                      className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-600"
                    >
                      <PhoneIcon size={18} />
                    </a>
                  )}
                </div>
              ))}
            </Card>
          </div>
        )}

        {lowStock.length > 0 && (
          <div className="space-y-2">
            <p className="flex items-center gap-2 px-1 text-sm font-semibold text-slate-500">
              <BoxIcon size={16} className="text-amber-500" />
              {t('reminders.lowStockItems')} ({lowStock.length})
            </p>
            <Card className="divide-y divide-slate-50">
              {lowStock.map((p) => (
                <button
                  key={p.id}
                  onClick={() => navigate('/products')}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-slate-50"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-500">
                    <BoxIcon size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">{p.name}</p>
                    <p className="text-xs text-slate-400">
                      {t('stock.stockQty')}: {p.stockQty} {p.unit}
                    </p>
                  </div>
                  <Badge tone={p.stockQty <= 0 ? 'red' : 'amber'}>
                    {p.stockQty <= 0 ? t('stock.outOfStock') : t('stock.lowBadge')}
                  </Badge>
                </button>
              ))}
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
